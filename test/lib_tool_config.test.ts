import {mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"

import {z} from "zod"

import {afterAll, beforeAll, describe, expect, spyOn, test} from "#test-harness"

import * as abort from "../src/lib_abort.js"
import {child_run_output_result} from "../src/lib_child.js"
import type {ToolConfigFiles} from "../src/lib_tool_config.js"
import {
  tool_config_default_describe,
  tool_config_default_get,
  tool_config_files_list,
  tool_config_files_read,
  tool_config_files_record,
  tool_config_files_value,
  tool_config_project_dir,
} from "../src/lib_tool_config.js"

const FILE_NAME = ".tool.json5"

const schema = z
  .object({
    env: z.record(z.string(), z.string()).optional(),
    llm_model: z.string().optional(),
    paths: z.string().array().optional(),
  })
  .strict()

type TestConfig = z.infer<typeof schema>

class ToolConfigTestAbort extends Error {}

let root: string
let home_dir: string
let project_dir: string

function files_read(project: string): ToolConfigFiles<TestConfig> {
  return tool_config_files_read({file_name: FILE_NAME, schema, tool_title: "Tool", home_dir, project_dir: project})
}

beforeAll(() => {
  // realpath, because git reports the top level with any symlink in the temporary directory resolved
  root = realpathSync(mkdtempSync(join(tmpdir(), "tool-config-")))
  home_dir = join(root, "home")
  project_dir = join(root, "project")

  mkdirSync(home_dir)
  mkdirSync(join(project_dir, "sub"), {recursive: true})

  writeFileSync(join(home_dir, FILE_NAME), "{llm_model: 'home-model', env: {A: 'home', B: 'home'}, paths: ['h']}")
  writeFileSync(join(project_dir, FILE_NAME), "{env: {B: 'project'}, paths: ['p']}")

  child_run_output_result(["git", "init", "--quiet", project_dir], {abort: true})
})

afterAll(() => {
  rmSync(root, {recursive: true, force: true})
})

describe("tool_config_project_dir", () => {
  test("finds the repository top level from a subdirectory", () => {
    expect(tool_config_project_dir(join(project_dir, "sub"))).toBe(project_dir)
  })

  test("falls back to the starting directory outside a repository", () => {
    expect(tool_config_project_dir(home_dir)).toBe(home_dir)
  })
})

describe("tool_config_files_read", () => {
  test("reads a missing file as an empty one", () => {
    const files = files_read(join(project_dir, "sub"))

    expect(files.project?.data).toEqual({})
  })

  test("leaves out the project file when it is the user file", () => {
    const files = files_read(home_dir)

    expect(files.project).toBe(undefined)
    expect(files.user.data.llm_model).toBe("home-model")
  })

  test("aborts on a file that does not fit the schema", () => {
    const bad_dir = join(root, "bad")
    mkdirSync(bad_dir)
    writeFileSync(join(bad_dir, FILE_NAME), "{unknown: 1}")

    const error = spyOn(abort, "abort_with_error").mockImplementation(() => {
      throw new ToolConfigTestAbort()
    })

    try {
      expect(() => files_read(bad_dir)).toThrow(ToolConfigTestAbort)
    } finally {
      error.mockRestore()
    }
  })
})

describe("tool_config_files_value", () => {
  test("names the file a value came from", () => {
    const files = files_read(project_dir)

    expect(tool_config_files_value({files, pick: (data) => data.llm_model})).toEqual({
      value: "home-model",
      file_path: join(home_dir, FILE_NAME),
    })
  })

  test("prefers the project file", () => {
    const files = files_read(project_dir)

    expect(tool_config_files_value({files, pick: (data) => data.env?.["B"]})?.value).toBe("project")
  })

  test("answers nothing when neither file sets the value", () => {
    const files = files_read(project_dir)

    expect(tool_config_files_value({files, pick: (data) => data.env?.["C"]})).toBe(undefined)
  })
})

describe("tool_config_files_record", () => {
  test("merges key by key with the project file winning", () => {
    const files = files_read(project_dir)

    expect(tool_config_files_record({files, pick: (data) => data.env})).toEqual({A: "home", B: "project"})
  })
})

describe("tool_config_default_get", () => {
  const ENV_KEY = "JET_TEST_TOOL_CONFIG_DEFAULT_7c1e4b"

  afterAll(() => {
    delete process.env[ENV_KEY]
  })

  test("prefers a config file value over the environment variable", () => {
    process.env[ENV_KEY] = "env-model"

    const files_value = {value: "file-model", file_path: "/home/someone/.tool.json5"}

    expect(tool_config_default_get({files_value, env_key: ENV_KEY, built_in: "built-in-model"})).toEqual({
      value: "file-model",
      source: "/home/someone/.tool.json5",
    })
  })

  test("falls back to the environment variable", () => {
    process.env[ENV_KEY] = "env-model"

    expect(tool_config_default_get({files_value: undefined, env_key: ENV_KEY, built_in: "built-in-model"})).toEqual({
      value: "env-model",
      source: ENV_KEY,
    })
  })

  test("falls back to the built-in value with no source", () => {
    delete process.env[ENV_KEY]

    expect(tool_config_default_get({files_value: undefined, env_key: ENV_KEY, built_in: "built-in-model"})).toEqual({
      value: "built-in-model",
      source: undefined,
    })
  })
})

describe("tool_config_default_describe", () => {
  test("names the source when there is one", () => {
    expect(tool_config_default_describe({value: "m", source: "/f"})).toBe("‘m’ from ‘/f’")
  })

  test("gives the value alone when it is built in", () => {
    expect(tool_config_default_describe({value: "m", source: undefined})).toBe("‘m’")
  })
})

describe("tool_config_files_list", () => {
  test("puts the user items before the project items", () => {
    const files = files_read(project_dir)

    expect(tool_config_files_list({files, pick: (data) => data.paths})).toEqual(["h", "p"])
  })
})
