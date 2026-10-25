import {closeSync, mkdtempSync, openSync, readFileSync, rmSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"

import {describe, expect, test} from "#test-harness"

import {
  child_result_timed_out,
  child_run_console,
  child_run_output_promise,
  child_run_output_result,
  child_timeout_seconds,
} from "../src/lib_child.js"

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

  // ‘cat’ reads stdin until end-of-file, so it only finishes inside the timeout if stdin is closed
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
  // lib_version shows this partial output when a version probe hangs, so it must survive the kill
  test("keeps what the child wrote before a timeout killed it", () => {
    const result = child_run_output_result(["bash", "-c", "echo partial-out; echo partial-err >&2; sleep 30"], {
      errors: true,
      non_zero: true,
      timeout: 500,
    })

    expect(child_result_timed_out(result)).toBe(true)
    expect(result.output).toBe("partial-out\npartial-err\n")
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
