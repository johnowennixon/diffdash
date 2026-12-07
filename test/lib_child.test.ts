import {closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"

import {afterAll, beforeAll, beforeEach, describe, expect, spyOn, test} from "#test-harness"

import type {ChildEnv} from "../src/lib_child.js"
import {
  child_env_is_secret_name,
  child_env_redact,
  child_result_timed_out,
  child_run_console,
  child_run_output_promise,
  child_run_output_result,
  child_spawn_detached,
  child_timeout_seconds,
} from "../src/lib_child.js"
import * as debug from "../src/lib_debug.js"
import {env_get} from "../src/lib_env.js"
import {inspect_obj_to_string} from "../src/lib_inspect.js"

describe("child_env_is_secret_name", () => {
  test("takes a name holding a secret word, in any case, as secret", () => {
    for (const name of ["MYSQL_PWD", "PGPASSWORD", "GITLAB_TOKEN", "STRIPE_SECRET_KEY", "db_pass", "ApiKey"]) {
      expect(child_env_is_secret_name(name)).toBe(true)
    }
  })

  test("takes a listed name as secret although it holds no secret word", () => {
    expect(child_env_is_secret_name("SLACK_WEBHOOK_URL")).toBe(true)
  })

  test("takes an ordinary name as not secret", () => {
    for (const name of ["PATH", "HOME", "LANG", "NODE_ENV"]) {
      expect(child_env_is_secret_name(name)).toBe(false)
    }
  })
})

describe("child_env_redact", () => {
  test("replaces the values of secret names and keeps the rest", () => {
    const env: ChildEnv = {PATH: "/usr/bin", MYSQL_PWD: "synthetic-password", SLACK_WEBHOOK_URL: "synthetic-hook"}

    expect(child_env_redact(env)).toEqual({PATH: "/usr/bin", MYSQL_PWD: "REDACTED", SLACK_WEBHOOK_URL: "REDACTED"})
  })

  test("leaves the given environment unchanged", () => {
    const env: ChildEnv = {GITLAB_TOKEN: "synthetic-token"}

    child_env_redact(env)

    expect(env).toEqual({GITLAB_TOKEN: "synthetic-token"})
  })
})

describe("debug output of the child’s input", () => {
  const SECRET = "synthetic-secret-value-for-test"
  const ORDINARY = "synthetic-ordinary-value-for-test"

  const env: ChildEnv = {PATH: env_get("PATH") ?? "", JN_TEST_ORDINARY: ORDINARY, JN_TEST_TOKEN: SECRET}

  const inspected: Array<string> = []

  let inspect_spy: ReturnType<typeof spyOn>

  beforeAll(() => {
    inspect_spy = spyOn(debug, "debug_inspect").mockImplementation((obj: unknown) => {
      inspected.push(inspect_obj_to_string(obj))
    })
  })

  afterAll(() => {
    inspect_spy.mockRestore()
  })

  beforeEach(() => {
    inspected.length = 0
  })

  // The ordinary value shows that the environment was printed at all, so the absence of the secret means something
  function inspected_includes(text: string): boolean {
    return inspected.some((line) => line.includes(text))
  }

  test("redacts a secret value from the synchronous runner", () => {
    child_run_output_result(["true"], {debug: true, env})

    expect(inspected_includes(ORDINARY)).toBe(true)
    expect(inspected_includes(SECRET)).toBe(false)
  })

  test("redacts a secret value from the asynchronous runner", async () => {
    await child_run_output_promise(["true"], {debug: true, env})

    expect(inspected_includes(ORDINARY)).toBe(true)
    expect(inspected_includes(SECRET)).toBe(false)
  })
})

describe("child_run_output_promise", () => {
  test("runs to completion when no timeout is given", async () => {
    const result = await child_run_output_promise(["bash", "-c", "echo hello"], {})

    expect(result.exit_code).toBe(0)
    expect(result.signal_code).toBe(null)
    expect(result.stdout.trim()).toBe("hello")
    expect(child_result_timed_out(result)).toBe(false)
  })

  test("runs to completion when the child finishes inside the timeout", async () => {
    const result = await child_run_output_promise(["bash", "-c", "echo hello"], {
      timeout: child_timeout_seconds(10),
    })

    expect(result.exit_code).toBe(0)
    expect(result.stdout.trim()).toBe("hello")
    expect(child_result_timed_out(result)).toBe(false)
  })

  test("kills the child and reports a timeout when it overruns", async () => {
    const result = await child_run_output_promise(["bash", "-c", "sleep 30"], {
      non_zero: true,
      timeout: 500,
    })

    expect(child_result_timed_out(result)).toBe(true)
    expect(result.signal_code).toBe("SIGTERM")
    expect(result.exit_code).toBe(null)
  })

  // Program ‘cat’ reads stdin until end-of-file, so it only finishes inside the timeout if stdin is closed
  test("gives the child end-of-file on stdin when there is no input", async () => {
    const result = await child_run_output_promise(["cat"], {non_zero: true, timeout: child_timeout_seconds(5)})

    expect(child_result_timed_out(result)).toBe(false)
    expect(result.exit_code).toBe(0)
    expect(result.stdout).toBe("")
  })

  test("writes the input to the child’s stdin", async () => {
    const result = await child_run_output_promise(["cat"], {input: "given", timeout: child_timeout_seconds(5)})

    expect(child_result_timed_out(result)).toBe(false)
    expect(result.stdout).toBe("given")
  })

  // The input is larger than a pipe holds, so the write is still pending when the child closes its stdin
  test("reports a child that closes its stdin unread by its exit, not by an error", async () => {
    const result = await child_run_output_promise(["bash", "-c", "exec 0<&-; sleep 0.2; echo done"], {
      input: "x".repeat(4_000_000),
      timeout: child_timeout_seconds(5),
    })

    expect(result.err).toBeUndefined()
    expect(result.exit_code).toBe(0)
    expect(result.stdout.trim()).toBe("done")
  })

  // execFile tears its pipes down on a timeout, so the close event still arrives. A kill from a
  // plain timer does not, and this is the case that would leave the promise pending forever.
  test("resolves on timeout even when a grandchild still holds the pipes open", async () => {
    const started = Date.now()

    const result = await child_run_output_promise(["bash", "-c", "sleep 30 & sleep 30"], {
      non_zero: true,
      timeout: 500,
    })

    const elapsed = Date.now() - started

    expect(child_result_timed_out(result)).toBe(true)
    expect(elapsed).toBeLessThan(5000)
  })
})

describe("child_run_output_result", () => {
  // Library lib_version shows this partial output when a version probe hangs, so it must survive the kill
  test("keeps what the child wrote before a timeout killed it", () => {
    const result = child_run_output_result(["bash", "-c", "echo partial-out; echo partial-err >&2; sleep 30"], {
      errors: true,
      non_zero: true,
      timeout: 500,
    })

    expect(child_result_timed_out(result)).toBe(true)
    expect(result.output).toBe("partial-out\npartial-err\n")
  })

  // The input is larger than a pipe holds, so the child closes its stdin with most of it unwritten
  test("counts a child that leaves its input unread by its exit, not as failed", () => {
    const result = child_run_output_result(["bash", "-c", "exec 0<&-; echo done"], {input: "x".repeat(4_000_000)})

    expect(result.err).toBeUndefined()
    expect(result.exit_code).toBe(0)
    expect(result.stdout.trim()).toBe("done")
  })

  test("still reports the exit status of a child that leaves its input unread", () => {
    const result = child_run_output_result(["bash", "-c", "exec 0<&-; exit 3"], {
      input: "x".repeat(4_000_000),
      non_zero: true,
    })

    expect(result.err).toBeUndefined()
    expect(result.exit_code).toBe(3)
  })
})

describe("child_run_console", () => {
  test("sends stdout to the given file descriptor", () => {
    const root = mkdtempSync(join(tmpdir(), "lib-child-"))
    const file_path = join(root, "stdout.txt")
    const stdout_fd = openSync(file_path, "w")

    try {
      expect(child_run_console(["bash", "-c", "echo one; echo two"], {stdout_fd})).toBe(true)
    } finally {
      closeSync(stdout_fd)
    }

    expect(readFileSync(file_path, "utf8")).toBe("one\ntwo\n")

    rmSync(root, {recursive: true, force: true})
  })
})

describe("child_spawn_detached", () => {
  test("starts the program with its arguments and returns without waiting for it", async () => {
    const root = mkdtempSync(join(tmpdir(), "lib-child-"))
    const file_path = join(root, "argv.txt")

    // Written under another name and renamed, so the file only appears once it is complete. A plain redirect creates
    // it empty first, and the wait below could then read it before the child had written anything.
    child_spawn_detached([
      "bash",
      "-c",
      'sleep 0.2; printf "%s|" "$@" > "$0.partial" && mv "$0.partial" "$0"',
      file_path,
      "one two",
      "three",
    ])

    expect(existsSync(file_path)).toBe(false)

    for (let attempt = 0; attempt < 50 && !existsSync(file_path); attempt++) {
      await new Promise((resolve) => {
        setTimeout(resolve, 100)
      })
    }

    expect(readFileSync(file_path, "utf8")).toBe("one two|three|")

    rmSync(root, {recursive: true, force: true})
  })
})
