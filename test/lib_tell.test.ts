import {afterAll, afterEach, beforeAll, beforeEach, describe, expect, spyOn, test} from "#test-harness"

import * as stdio from "../src/lib_stdio_write.js"
import {
  tell_action,
  tell_blank,
  tell_debug,
  tell_enables,
  tell_error,
  tell_info,
  tell_nowhere,
  tell_okay,
  tell_plain,
  tell_success,
  tell_warning,
} from "../src/lib_tell.js"

const ENABLES_SAVED = {...tell_enables}

function tell_every_kind(): void {
  tell_plain("plain")
  tell_error("error")
  tell_warning("warning")
  tell_success("success")
  tell_info("info")
  tell_action("action")
  tell_debug("debug")
  tell_blank()
  tell_okay()
}

describe("tell quiet", () => {
  let stderr: ReturnType<typeof spyOn>
  let stdout: ReturnType<typeof spyOn>

  beforeAll(() => {
    stderr = spyOn(stdio, "stdio_write_stderr_linefeed").mockImplementation(tell_nowhere)
    stdout = spyOn(stdio, "stdio_write_stdout_linefeed").mockImplementation(tell_nowhere)
  })

  afterAll(() => {
    stderr.mockRestore()
    stdout.mockRestore()
  })

  beforeEach(() => {
    stderr.mockClear()
    stdout.mockClear()

    tell_enables.ansi = false
    tell_enables.okay = true
    tell_enables.stdout = false
    tell_enables.timestamp = false
  })

  afterEach(() => {
    Object.assign(tell_enables, ENABLES_SAVED)
  })

  function written(): Array<unknown> {
    return stderr.mock.calls.map((call: Array<unknown>) => call[0])
  }

  test("writes every kind of message when quiet is off", () => {
    tell_enables.quiet = false

    tell_every_kind()

    expect(written()).toEqual(["plain", "error", "warning", "success", "info", "action", "debug", "", "Okay"])
    expect(stdout).not.toHaveBeenCalled()
  })

  test("keeps only errors, warnings and debug output when quiet is on", () => {
    tell_enables.quiet = true

    tell_every_kind()

    expect(written()).toEqual(["error", "warning", "debug"])
    expect(stdout).not.toHaveBeenCalled()
  })

  test("keeps warnings on stdout when quiet and stdout are both on", () => {
    tell_enables.quiet = true
    tell_enables.stdout = true

    tell_every_kind()

    expect(stdout.mock.calls.map((call: Array<unknown>) => call[0])).toEqual(["error", "warning", "debug"])
    expect(stderr).not.toHaveBeenCalled()
  })
})
