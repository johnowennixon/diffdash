import type {
  ExecFileOptionsWithStringEncoding,
  IOType,
  SpawnSyncOptionsWithStringEncoding,
  SpawnSyncReturns,
  StdioOptions,
} from "node:child_process"
import {execFile, spawn, spawnSync} from "node:child_process"
import fs from "node:fs"
import os from "node:os"

import {abort_with_error} from "./lib_abort.js"
import {arg_convert_to_string, arg_convert_to_vector} from "./lib_arg_convert.js"
import type {ArgString, ArgUnion, ArgVector} from "./lib_arg_type.js"
import {assert_type_string} from "./lib_assert_type.js"
import {CALENDAR_SECOND_MILLISECONDS} from "./lib_calendar.js"
import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {SPACE} from "./lib_char_punctuation.js"
import {debug_channels, debug_inspect} from "./lib_debug.js"
import {enabled_from_env} from "./lib_enabled.js"
import {file_io_read_text} from "./lib_file_io.js"
import {file_path_join} from "./lib_file_path.js"
import {file_sync_remove_file} from "./lib_file_sync.js"
import type {TellSync} from "./lib_tell.js"
import {tell_error, tell_warning} from "./lib_tell.js"
import {text_split_lines} from "./lib_text.js"

export type ChildEnv = Record<string, string> // was NodeJS.ProcessEnv but namespace NodeJS not in globals package

export type ChildOptions = {
  abort?: boolean
  always?: boolean
  cwd?: string | undefined
  debug?: boolean
  env?: ChildEnv | undefined
  errors?: boolean
  errors_merge?: boolean // give the child one file descriptor for both streams, preserving the order it wrote them
  ignore?: boolean
  input?: string | undefined
  inspect?: boolean
  interactive?: boolean
  max_buffer?: number
  no_accumulate?: boolean
  non_zero?: boolean // do not treat a non-zero error code as a failure
  output?: boolean
  shell?: boolean
  swallow?: boolean
  swallow_stderr?: boolean
  stdout_fd?: number // send stdout to this open file descriptor, for output too large to hold in a string
  timeout?: number | undefined
  warn?: boolean
}

export type ChildResult = {
  options: ChildOptions
  err: Error | undefined
  signal_code: string | null
  exit_code: number | null
  stdout: string
  stderr: string
  output: string
  timed_out?: boolean
}

export type ChildGenericSyncReturn = SpawnSyncReturns<string>

export function child_timeout_seconds(seconds: number): number {
  const milliseconds = seconds * CALENDAR_SECOND_MILLISECONDS

  return milliseconds
}

function child_is_debug_input(options: ChildOptions): boolean {
  return debug_channels.child_input || (options.debug !== undefined && options.debug)
}

// Callers put secrets in a child’s environment on purpose, to keep them off its command line, and most pass the
// whole parent environment along with them, so debug output must not print those values.

const CHILD_ENV_REDACTED = "REDACTED"

// Names that hold a secret but contain none of the words in the pattern below
const CHILD_ENV_SECRET_NAMES: ReadonlySet<string> = new Set(["SLACK_WEBHOOK_URL"])

const CHILD_ENV_SECRET_PATTERN = /AUTH|COOKIE|CREDENTIAL|KEY|PASS|PWD|SECRET|SESSION|TOKEN/i

// Shows the values as they are, for the rare case where the value itself is what needs checking
const child_env_unredacted: boolean = enabled_from_env("lib_child_env_unredacted")

export function child_env_is_secret_name(name: string): boolean {
  return CHILD_ENV_SECRET_NAMES.has(name) || CHILD_ENV_SECRET_PATTERN.test(name)
}

export function child_env_redact(env: ChildEnv): ChildEnv {
  const redacted: ChildEnv = {}

  for (const [name, value] of Object.entries(env)) {
    redacted[name] = child_env_is_secret_name(name) ? CHILD_ENV_REDACTED : value
  }

  return redacted
}

function child_env_for_debug(env: ChildEnv | undefined): ChildEnv | undefined {
  return env === undefined || child_env_unredacted ? env : child_env_redact(env)
}

// Two pipes cannot preserve the order in which the child wrote to stdout and stderr, because each is
// drained separately. Handing the child a single file descriptor for both does, in the same way that
// a shell redirection of ‘2>&1’ does, and a file rather than a pipe also avoids any buffer limit.

let child_merge_counter = 0

function child_merge_open(): {merge_fd: number; merge_path: string} {
  child_merge_counter += 1

  const merge_path = file_path_join(os.tmpdir(), `child-merge-${process.pid}-${child_merge_counter}.txt`)
  const merge_fd = fs.openSync(merge_path, "w")

  return {merge_fd, merge_path}
}

function child_merge_close(merge_fd: number, merge_path: string): string {
  fs.closeSync(merge_fd)

  const text = file_io_read_text(merge_path)

  file_sync_remove_file(merge_path)

  return text
}

function child_spawn_error_is_epipe(err: Error | undefined): boolean {
  return err !== undefined && "code" in err && err.code === "EPIPE"
}

export function child_result_failed(result: ChildResult): boolean {
  const {options, err, signal_code, exit_code} = result
  const {non_zero} = options

  return err !== undefined || signal_code !== null || (!non_zero && exit_code !== null && exit_code > 0)
}

// The synchronous runner reports a timeout through an ETIMEDOUT error from spawnSync, but the
// asynchronous one gets no error event at all: execFile just kills the child, so the promise
// records the fact itself and this reads whichever of the two is available.
export function child_result_timed_out(result: ChildResult): boolean {
  if (result.timed_out === true) {
    return true
  }

  return result.err?.message?.endsWith(SPACE + "ETIMEDOUT") ?? false
}

export function child_run_generic_result(argu: ArgUnion, options: ChildOptions): ChildResult {
  const {
    abort,
    cwd,
    env,
    errors,
    errors_merge,
    input,
    inspect,
    interactive,
    max_buffer,
    shell,
    swallow,
    swallow_stderr,
    timeout,
    warn,
  } = options

  const args: ArgString = arg_convert_to_string(argu)
  const argv: ArgVector = arg_convert_to_vector(argu)

  const merging: boolean = Boolean(errors_merge) && Boolean(options.output)
  const merge = merging ? child_merge_open() : undefined

  const iotype_stdin: IOType = input ? "pipe" : interactive ? "inherit" : "ignore"
  const iotype_stdout: IOType | number = options.stdout_fd ?? (options.output ? "pipe" : swallow ? "ignore" : "inherit")
  const iotype_stderr: IOType = options.output ? "pipe" : swallow || swallow_stderr ? "ignore" : "inherit"

  const stdio: StdioOptions = merge
    ? [iotype_stdin, merge.merge_fd, merge.merge_fd]
    : [iotype_stdin, iotype_stdout, iotype_stderr]

  const spawn_sync_options: SpawnSyncOptionsWithStringEncoding = {
    cwd,
    input,
    stdio,
    env,
    shell,
    timeout,
    encoding: "utf8",
    maxBuffer: max_buffer,
  }

  if (child_is_debug_input(options)) {
    debug_inspect(args)
    debug_inspect(argv)
    debug_inspect({...spawn_sync_options, env: child_env_for_debug(env)})
  }

  const command: string = shell ? arg_convert_to_string(argu) : assert_type_string(argv[0])
  const extras: Array<string> = shell ? [] : argv.slice(1)

  const spawned = spawnSync(command, extras, spawn_sync_options)

  // Be careful: stdout and stderr can actually be undefined at runtime despite their declared type
  const {error: spawn_err, signal: signal_code, status: exit_code, stdout = EMPTY, stderr = EMPTY} = spawned

  // Under Node, a child that exits without reading all its input leaves spawnSync reporting ‘EPIPE’ beside the
  // child’s real status. It means only that the child did not want the input, so the status decides, as it does
  // in the asynchronous runner.
  const err = child_spawn_error_is_epipe(spawn_err) ? undefined : spawn_err

  // When merging, the child wrote both streams to the merge file, so nothing came back through a pipe
  const merged: string | undefined = merge ? child_merge_close(merge.merge_fd, merge.merge_path) : undefined

  const text_stdout: string = merged ?? stdout
  const text_stderr: string = merged === undefined ? stderr : EMPTY

  const output: string = errors ? text_stdout.concat(text_stderr) : text_stdout

  const result: ChildResult = {
    options,
    err,
    signal_code,
    exit_code,
    stdout: text_stdout,
    stderr: text_stderr,
    output,
  }

  const failed: boolean = child_result_failed(result)

  if (debug_channels.child_output || (failed && inspect)) {
    debug_inspect(spawned)
  }

  if (failed) {
    const timedout = child_result_timed_out(result)
    const reason = timedout ? "timed out" : "failed"
    const message = `Child process ${reason}`

    if (abort) {
      if (stderr) {
        tell_error(stderr)
      }
      abort_with_error(message)
    }
    if (warn) {
      tell_warning(message)
    }
  }

  return result
}

export function child_run_console(argu: ArgUnion, options: ChildOptions): boolean {
  const result = child_run_generic_result(argu, options)
  const failed = child_result_failed(result)

  return !failed
}

// For starting a GUI program that outlives this one, so nothing is waited for or reported back
export function child_spawn_detached(argv: ArgVector): void {
  const [program, ...args] = argv

  const child = spawn(assert_type_string(program), args, {detached: true, stdio: "ignore"})

  child.unref()
}

export function child_run_output_result(argu: ArgUnion, options: ChildOptions): ChildResult {
  options.output = true

  return child_run_generic_result(argu, options)
}

export function child_run_output_text(argu: ArgUnion, options: ChildOptions): string {
  options.output = true

  const result = child_run_generic_result(argu, options)
  const failed = child_result_failed(result)

  if (failed && !options.always) {
    return EMPTY
  }

  return result.output
}

export function child_run_output_promise(
  argu: ArgUnion,
  options: ChildOptions,
  teller?: TellSync,
): Promise<ChildResult> {
  const {cwd, env, input, max_buffer, no_accumulate, timeout} = options

  return new Promise((resolve, _) => {
    const argv = arg_convert_to_vector(argu)

    // The timeout is deliberately not handed to execFile; see the timer below.
    const exec_file_options: ExecFileOptionsWithStringEncoding = {
      cwd,
      env,
      maxBuffer: max_buffer,
    }

    if (child_is_debug_input(options)) {
      debug_inspect(argv)
      debug_inspect({...exec_file_options, env: child_env_for_debug(env)})
    }

    const file = assert_type_string(argv[0])
    const child = execFile(file, argv.slice(1), exec_file_options)

    let cumulative_err: Error | undefined
    let cumulative_stdout: string = EMPTY
    let cumulative_stderr: string = EMPTY
    let cumulative_output: string = EMPTY
    let resolved = false
    let timed_out = false

    // This timer both records the timeout and performs the kill. execFile's own timeout kills the
    // child without emitting anything that distinguishes that kill from any other signal, and a
    // separate marker timer of the same length races it: under load execFile's timer fires a turn
    // earlier, the close event arrives, and the result resolves with the marker still unset.
    // Owning the timer means the mark and the kill can not be separated.
    //
    // The teardown copies what execFile does on its timeout. Destroying the pipes as well as
    // signalling the child is what makes the close event arrive when the child has left a
    // grandchild holding them open, which is exactly the shape of a git that has spawned a stuck
    // ssh. A plain kill on the child alone leaves the promise pending for as long as that
    // grandchild lives.
    //
    // The timer is cleared on close, or it would hold the event loop open until it expired.
    const timeout_timer =
      timeout !== undefined && timeout > 0
        ? setTimeout(() => {
            timed_out = true
            child.stdout?.destroy()
            child.stderr?.destroy()
            child.kill()
          }, timeout)
        : undefined

    function process_data_output(add_string: string): void {
      cumulative_output += add_string

      if (teller && cumulative_output.endsWith(LF)) {
        for (const line of text_split_lines(cumulative_output)) {
          teller(line)
        }

        cumulative_output = EMPTY
      }

      if (resolved) {
        tell_warning("Received data when resolved: " + add_string)
      }
    }

    child.stdout?.on("data", (add: string | Buffer): void => {
      const add_string = add.toString()
      if (no_accumulate !== true) {
        cumulative_stdout += add_string
      }
      process_data_output(add_string)
    })

    child.stderr?.on("data", (add: string | Buffer): void => {
      const add_string = add.toString()
      if (no_accumulate !== true) {
        cumulative_stderr += add_string
      }
      process_data_output(add_string)
    })

    child.on("error", (err: Error) => {
      cumulative_err = err
    })

    // A child that closes its stdin before taking all its input makes the write fail with ‘EPIPE’, and
    // with no listener that error ends this whole program. It means only that the child did not want the
    // input, and its exit status still says how it ended, so it is ignored. Any other error is the child’s.
    child.stdin?.on("error", (err: Error) => {
      if (!child_spawn_error_is_epipe(err)) {
        cumulative_err ??= err
      }
    })

    // execFile hands the child a stdin pipe, and a pipe nobody writes to or closes leaves a child
    // that reads stdin waiting for ever. Ending it at once gives the child end-of-file, as the
    // synchronous runner’s ignored stdin does, after writing any input it was given.
    child.stdin?.end(input)

    child.on("close", (exit_code: number | null, signal_code: string | null) => {
      if (timeout_timer !== undefined) {
        clearTimeout(timeout_timer)
      }

      if (debug_channels.child_output) {
        debug_inspect(child)
      }

      if (teller && cumulative_output) {
        for (const line of text_split_lines(cumulative_output)) {
          teller(line)
        }

        cumulative_output = EMPTY
      }

      const err = cumulative_err
      const stdout = cumulative_stdout
      const stderr = cumulative_stderr
      const output = cumulative_output

      const result: ChildResult = {options, err, signal_code, exit_code, stdout, stderr, output, timed_out}

      if (resolved) {
        tell_warning("Duplicate close event")
      } else {
        resolve(result)
        resolved = true
      }
    })
  })
}
