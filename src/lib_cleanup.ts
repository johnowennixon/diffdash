import type {CallbackPromise} from "./lib_callback.js"
import {debug_channels} from "./lib_debug.js"
import {stdio_write_stderr_linefeed} from "./lib_stdio_write.js"
import {tell_debug, tell_error, tell_okay, tell_warning} from "./lib_tell.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

let exit_okay = false

type CleanupWhen = "quick" | "slow"

type CleanupRegistration = {
  id: symbol
  name: string
  when: CleanupWhen
  callback: CallbackPromise
  done: boolean
}

const cleanups: Array<CleanupRegistration> = []

export function cleanup_register(name: string, when: CleanupWhen, callback: CallbackPromise): symbol {
  const id = Symbol("lib_cleanup_register")
  const cleanup: CleanupRegistration = {id, name, when, callback, done: false}

  cleanups.push(cleanup)

  return id
}

export function cleanup_unregister(id: symbol): void {
  for (let index = 0; index < cleanups.length; index++) {
    if (cleanups[index]?.id === id) {
      void cleanups.splice(index, 1)
      return
    }
  }

  tell_warning("Unable to find cleanup to unregister")
}

async function cleanup_perform_some(when: CleanupWhen): Promise<void> {
  for (const cleanup of cleanups.toReversed()) {
    if (cleanup.done) {
      continue
    }

    if (cleanup.when !== when) {
      continue
    }

    cleanup.done = true

    if (debug_channels.cleanup) {
      tell_debug(`Performing cleanup: ${qss(cleanup.name)}…`)
    }

    await cleanup.callback()
  }
}

export async function cleanup_perform(): Promise<void> {
  await cleanup_perform_some("quick")
  await cleanup_perform_some("slow")
}

function cleanup_perform_some_now(when: CleanupWhen): void {
  for (const cleanup of cleanups.toReversed()) {
    if (cleanup.done) {
      continue
    }

    if (cleanup.when !== when) {
      continue
    }

    cleanup.done = true

    if (debug_channels.cleanup) {
      tell_debug(`Performing cleanup: ${qss(cleanup.name)}…`)
    }

    void cleanup.callback()
  }
}

function cleanup_perform_now(): void {
  cleanup_perform_some_now("quick")
  cleanup_perform_some_now("slow")
}

export function cleanup_set_exit_okay(value: boolean): void {
  exit_okay = value
}

// Once the ‘exit’ event fires, the event loop never turns again: awaited
// continuations are scheduled as microtasks and silently dropped. So the exit
// path must call the callbacks without awaiting, which runs each callback’s
// synchronous body in full - all an exit path can ever get.
function cleanup_handle_exit(code: number): void {
  if (debug_channels.cleanup) {
    tell_debug("Handling exit…")
  }

  cleanup_perform_now()

  if (exit_okay && code === 0) {
    if (debug_channels.cleanup) {
      tell_debug("Telling okay on exit…")
    }
    tell_okay()
  }
}

const CLEANUP_SIGNALS: Array<NodeJS.Signals> = ["SIGINT", "SIGTERM", "SIGHUP"]

let is_handling_signal = false

// The listener is passed in rather than named directly, so that the handler below can stay
// synchronous and still be the exact reference that gets detached.
async function cleanup_signal_reraise(
  signal: NodeJS.Signals,
  listener: (signal: NodeJS.Signals) => void,
): Promise<void> {
  tell_error(`Handling ${signal} signal…`)

  await cleanup_perform()

  if (debug_channels.cleanup) {
    tell_debug(`Sending ${signal} to this process…`)
  }

  // Detach our handler first so the re-raised signal performs its default
  // action (terminating the process) instead of re-entering this function.
  process.removeListener(signal, listener)
  process.kill(process.pid, signal)
}

function cleanup_handle_signal(signal: NodeJS.Signals): void {
  if (is_handling_signal) {
    return
  }
  is_handling_signal = true

  void cleanup_signal_reraise(signal, cleanup_handle_signal)
}

// For a process that is ended by a signal as a matter of routine, such as a
// test runner's worker, where reporting the signal would only be noise.
export function cleanup_signals_detach(): void {
  for (const signal of CLEANUP_SIGNALS) {
    process.removeListener(signal, cleanup_handle_signal)
  }
}

function cleanup_handle_uncaught_exception(error: unknown, _origin: string): void {
  tell_error("Handling uncaught exception…")

  if (error instanceof Error && error.stack) {
    stdio_write_stderr_linefeed(error.stack)
  }

  process.exitCode = 1
}

// Set the event handlers ...

process.on("exit", cleanup_handle_exit)

for (const signal of CLEANUP_SIGNALS) {
  process.on(signal, cleanup_handle_signal)
}

process.on("uncaughtException", cleanup_handle_uncaught_exception)
