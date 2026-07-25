import {writeSync} from "node:fs"

import {LF} from "./lib_char_control.js"

const STDOUT_DESCRIPTOR = 1
const STDERR_DESCRIPTOR = 2

function stdio_write_error_code(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String((error as {code: unknown}).code)
  }

  return undefined
}

// A single writeSync to a pipe stops at the pipe buffer (64 KB) and reports how much it took, so anything
// longer must be written in a loop or the remainder is silently lost. The offset counts bytes from a Buffer
// because a partial write is measured in bytes and would otherwise split a multi-byte character.
function stdio_write_descriptor(descriptor: number, message: string): void {
  const data = Buffer.from(message)

  let offset = 0

  while (offset < data.length) {
    try {
      offset += writeSync(descriptor, data, offset)
    } catch (error) {
      // A full pipe with no reader ready reports EAGAIN; the write has to be retried, not abandoned.
      if (stdio_write_error_code(error) !== "EAGAIN") {
        throw error
      }
    }
  }
}

export function stdio_write_stdout(message: string): void {
  stdio_write_descriptor(STDOUT_DESCRIPTOR, message)
}

export function stdio_write_stdout_linefeed(message: string): void {
  stdio_write_stdout(message + LF)
}

export function stdio_write_stderr(message: string): void {
  stdio_write_descriptor(STDERR_DESCRIPTOR, message)
}

export function stdio_write_stderr_linefeed(message: string): void {
  stdio_write_stderr(message + LF)
}
