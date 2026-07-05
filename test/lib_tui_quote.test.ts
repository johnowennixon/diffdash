import {describe, expect, test} from "#test-harness"

import {
  tui_quote_backtick,
  tui_quote_bracket_angle,
  tui_quote_bracket_round,
  tui_quote_bracket_square,
  tui_quote_plain_double,
  tui_quote_plain_single,
  tui_quote_smart_double,
  tui_quote_smart_single,
} from "../src/lib_tui_quote.js"

describe("tui_quote_plain_double", () => {
  test("wraps in straight double quotes", () => {
    expect(tui_quote_plain_double("x")).toBe('"x"')
  })
})

describe("tui_quote_plain_single", () => {
  test("wraps in straight single quotes", () => {
    expect(tui_quote_plain_single("x")).toBe("'x'")
  })
})

describe("tui_quote_smart_double", () => {
  test("wraps in smart double quotes", () => {
    expect(tui_quote_smart_double("x")).toBe("“x”")
  })
})

describe("tui_quote_smart_single", () => {
  test("wraps in smart single quotes", () => {
    expect(tui_quote_smart_single("x")).toBe("‘x’")
  })
})

describe("tui_quote_bracket_round", () => {
  test("wraps in round brackets", () => {
    expect(tui_quote_bracket_round("x")).toBe("(x)")
  })
})

describe("tui_quote_bracket_square", () => {
  test("wraps in square brackets", () => {
    expect(tui_quote_bracket_square("x")).toBe("[x]")
  })
})

describe("tui_quote_bracket_angle", () => {
  test("wraps in angle brackets", () => {
    expect(tui_quote_bracket_angle("x")).toBe("<x>")
  })
})

describe("tui_quote_backtick", () => {
  test("wraps in backticks", () => {
    expect(tui_quote_backtick("x")).toBe("`x`")
  })
})
