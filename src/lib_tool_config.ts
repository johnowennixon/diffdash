import type {z} from "zod"

import {abort_with_error} from "./lib_abort.js"
import {child_run_output_text} from "./lib_child.js"
import {env_get} from "./lib_env.js"
import {file_io_read_text} from "./lib_file_io.js"
import {file_is_file} from "./lib_file_is.js"
import {file_path_absolute, file_path_join} from "./lib_file_path.js"
import {json5_parse} from "./lib_json5.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

export type ToolConfigFile<T> = {
  file_path: string
  data: T
}

// The project file is absent when it is the user file, which happens when a tool runs in the home directory
export type ToolConfigFiles<T> = {
  user: ToolConfigFile<T>
  project: ToolConfigFile<T> | undefined
}

export type ToolConfigValue = {
  value: string
  file_path: string
}

// The source is the config file or environment variable the value came from, and is absent for a built-in value
export type ToolConfigDefault = {
  value: string
  source: string | undefined
}

// A tool acts on the whole repository wherever it is started, so its project config lives at the top level,
// falling back to the starting directory outside a repository
export function tool_config_project_dir(start_dir: string): string {
  const toplevel = child_run_output_text(["git", "-C", start_dir, "rev-parse", "--show-toplevel"], {
    swallow_stderr: true,
  }).trim()

  return toplevel || start_dir
}

// Every field of a tool config schema is optional, so a missing file parses as an empty one
export function tool_config_file_read<T>({
  file_path,
  schema,
  tool_title,
}: {
  file_path: string
  schema: z.ZodType<T>
  tool_title: string
}): ToolConfigFile<T> {
  if (!file_is_file(file_path)) {
    return {file_path, data: schema.parse({})}
  }

  const config_content = file_io_read_text(file_path)
  const parsed_json = json5_parse(config_content)

  const validation_result = schema.safeParse(parsed_json)
  if (!validation_result.success) {
    abort_with_error(`Unable to parse ${tool_title} config file: ${qss(file_path)}`)
  }

  return {file_path, data: validation_result.data}
}

export function tool_config_files_read<T>({
  file_name,
  schema,
  tool_title,
  home_dir,
  project_dir,
}: {
  file_name: string
  schema: z.ZodType<T>
  tool_title: string
  home_dir: string
  project_dir: string
}): ToolConfigFiles<T> {
  const user_path = file_path_join(home_dir, file_name)
  const project_path = file_path_join(project_dir, file_name)

  const user = tool_config_file_read({file_path: user_path, schema, tool_title})

  if (file_path_absolute(project_path) === file_path_absolute(user_path)) {
    return {user, project: undefined}
  }

  const project = tool_config_file_read({file_path: project_path, schema, tool_title})

  return {user, project}
}

// The project file wins over the user file, and the answer says which file it came from
export function tool_config_files_value<T>({
  files,
  pick,
}: {
  files: ToolConfigFiles<T>
  pick: (data: T) => string | undefined
}): ToolConfigValue | undefined {
  for (const file of [files.project, files.user]) {
    if (file === undefined) {
      continue
    }

    const value = pick(file.data)
    if (value !== undefined) {
      return {value, file_path: file.file_path}
    }
  }

  return undefined
}

// Entries are merged key by key, with the project file winning
export function tool_config_files_record<T>({
  files,
  pick,
}: {
  files: ToolConfigFiles<T>
  pick: (data: T) => Record<string, string> | undefined
}): Record<string, string> {
  const project_record = files.project === undefined ? undefined : pick(files.project.data)

  return {...pick(files.user.data), ...project_record}
}

// The user file’s items come first, followed by the project file’s
export function tool_config_files_list<T>({
  files,
  pick,
}: {
  files: ToolConfigFiles<T>
  pick: (data: T) => Array<string> | undefined
}): Array<string> {
  const project_list = files.project === undefined ? undefined : pick(files.project.data)

  return [...(pick(files.user.data) ?? []), ...(project_list ?? [])]
}

// Precedence: a config file, then the environment variable, then the value built into the tool. The variable is
// read when called, so that a config file’s env entries applied beforehand can set it.
export function tool_config_default_get({
  files_value,
  env_key,
  built_in,
}: {
  files_value: ToolConfigValue | undefined
  env_key: string
  built_in: string
}): ToolConfigDefault {
  if (files_value !== undefined) {
    return {value: files_value.value, source: files_value.file_path}
  }

  const env_value = env_get(env_key)
  if (env_value !== null) {
    return {value: env_value, source: env_key}
  }

  return {value: built_in, source: undefined}
}

export function tool_config_default_describe(tool_config_default: ToolConfigDefault): string {
  const {value, source} = tool_config_default

  return source === undefined ? qss(value) : `${qss(value)} from ${qss(source)}`
}
