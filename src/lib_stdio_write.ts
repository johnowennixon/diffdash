import {writeSync} from "node:fs"

import {LF} from "./lib_char_control.js"

const STDOUT_DESCRIPTOR = 1
const STDERR_DESCRIPTOR = 2

function stdio_write_error_code(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String(error.code)
  }

  return undefined
}

const STDIO_WRITE_RETRY_PAUSE_MS = 1

const stdio_write_pause_array = new Int32Array(new SharedArrayBuffer(4))

// Atomics.wait always times out here (nothing ever notifies), giving a synchronous pause with
// no busy-waiting and no dependency on any other module
function stdio_write_pause(): void {
  Atomics.wait(stdio_write_pause_array, 0, 0, STDIO_WRITE_RETRY_PAUSE_MS)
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

      // Pause briefly before retrying, or a persistently full pipe would spin at 100% CPU
      stdio_write_pause()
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
