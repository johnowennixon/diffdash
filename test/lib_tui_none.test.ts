import {describe, expect, test} from "#test-harness"

import {tui_none_blank, tui_none_dash} from "../src/lib_tui_none.js"

describe("tui_none_blank", () => {
  test("returns empty string for null", () => {
    expect(tui_none_blank(null)).toBe("")
  })

  test("returns empty string for undefined", () => {
    expect(tui_none_blank(undefined)).toBe("")
  })

  test("returns empty string for empty string input", () => {
    expect(tui_none_blank("")).toBe("")
  })

  test("stringifies a number", () => {
    expect(tui_none_blank(42)).toBe("42")
  })

  test("returns a non-empty string unchanged", () => {
    expect(tui_none_blank("hi")).toBe("hi")
  })

  test("stringifies zero rather than treating it as none", () => {
    expect(tui_none_blank(0)).toBe("0")
  })
})

describe("tui_none_dash", () => {
  test("returns a dash for null", () => {
    expect(tui_none_dash(null)).toBe("-")
  })

  test("returns a dash for empty string", () => {
    expect(tui_none_dash("")).toBe("-")
  })

  test("returns the value when present", () => {
    expect(tui_none_dash("x")).toBe("x")
  })
})
