import {describe, expect, test} from "#test-harness"

import {tui_repeat_spaces} from "../src/lib_tui_repeat.js"

describe("tui_repeat_spaces", () => {
  test("returns the requested number of spaces", () => {
    expect(tui_repeat_spaces(3)).toBe(" ".repeat(3))
  })

  test("returns empty string for zero", () => {
    expect(tui_repeat_spaces(0)).toBe("")
  })
})
