import {ansi_red, ansi_yellow} from "./lib_ansi.js"
import {stdio_write_stderr_linefeed} from "./lib_stdio_write.js"

export const ABORT_EXIT_SUCCESS = 0
export const ABORT_EXIT_FAILED = 1

export function abort_exit(exitcode: number): never {
  process.exit(exitcode)
}

export function abort_with_warning(message: string): never {
  if (process.stdout.isTTY) {
    process.stdout.clearLine(0)
    process.stdout.cursorTo(0)
  }

  stdio_write_stderr_linefeed(ansi_yellow(message))

  abort_exit(ABORT_EXIT_FAILED)
}

export function abort_with_error(message: string): never {
  if (process.stdout.isTTY) {
    process.stdout.clearLine(0)
    process.stdout.cursorTo(0)
  }

  stdio_write_stderr_linefeed(ansi_red(message))

  abort_exit(ABORT_EXIT_FAILED)
}
