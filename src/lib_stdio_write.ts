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

// 128 plus SIGPIPE’s number, the status a program killed by that signal reports
const STDIO_WRITE_EXIT_SIGPIPE = 141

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
      const code = stdio_write_error_code(error)

      // A full pipe with no reader ready reports EAGAIN; the write has to be retried, not abandoned.
      if (code === "EAGAIN") {
        // Pause briefly before retrying, or a persistently full pipe would spin at 100% CPU
        stdio_write_pause()
        continue
      }

      // The reader has closed the pipe, as ‘program | head’ does. A program written in C dies of
      // SIGPIPE here, which Node suppresses in favour of this exception, so emulate that death.
      // There is nowhere left to report anything, and returning instead would let the caller run on
      // and exit successfully, making a truncated run look like a complete one.
      if (code === "EPIPE") {
        process.exit(STDIO_WRITE_EXIT_SIGPIPE)
      }

      throw error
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
