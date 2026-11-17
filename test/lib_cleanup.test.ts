import {describe, expect, test} from "#test-harness"

import {cleanup_signals_detach} from "../src/lib_cleanup.js"

const SIGNALS: Array<NodeJS.Signals> = ["SIGINT", "SIGTERM", "SIGHUP"]

function other_listener(): void {
  // Present only to show that detaching leaves it in place.
}

function listener_names(signal: NodeJS.Signals): Array<string> {
  return process.listeners(signal).map((listener) => listener.name)
}

describe("cleanup_signals_detach", () => {
  test("removes the cleanup handler from each signal and leaves other listeners", () => {
    for (const signal of SIGNALS) {
      expect(listener_names(signal)).toContain("cleanup_handle_signal")
      process.on(signal, other_listener)
    }

    cleanup_signals_detach()

    for (const signal of SIGNALS) {
      expect(listener_names(signal)).not.toContain("cleanup_handle_signal")
      expect(listener_names(signal)).toContain("other_listener")
      process.removeListener(signal, other_listener)
    }
  })

  test("does nothing when called again", () => {
    cleanup_signals_detach()

    for (const signal of SIGNALS) {
      expect(listener_names(signal)).not.toContain("cleanup_handle_signal")
    }
  })
})
