import {describe, expect, test} from "#test-harness"

import {tui_justify_centre, tui_justify_left, tui_justify_right, tui_justify_zero} from "../src/lib_tui_justify.js"

describe("tui_justify_left", () => {
  test("pads on the right to the requested width", () => {
    expect(tui_justify_left(5, "ab")).toBe("ab   ")
  })

  test("leaves longer strings unchanged without truncation", () => {
    expect(tui_justify_left(2, "abcd")).toBe("abcd")
  })

  test("truncates plainly when truncate is set", () => {
    expect(tui_justify_left(2, "abcd", false, true)).toBe("ab")
  })

  test("truncates with ellipsis when ellipsis is set", () => {
    expect(tui_justify_left(4, "abcdef", true)).toBe("ab …")
  })
})

describe("tui_justify_right", () => {
  test("pads on the left to the requested width", () => {
    expect(tui_justify_right(5, "ab")).toBe("   ab")
  })
})

describe("tui_justify_centre", () => {
  test("centres a short line with even padding", () => {
    expect(tui_justify_centre({line: "ab", width: 6})).toBe("  ab  ")
  })

  test("gives the extra pad to the right when uneven", () => {
    expect(tui_justify_centre({line: "ab", width: 5})).toBe(" ab  ")
  })

  test("returns the line unchanged when it is at least as wide", () => {
    expect(tui_justify_centre({line: "abcd", width: 4})).toBe("abcd")
  })

  test("uses the supplied pad character", () => {
    expect(tui_justify_centre({line: "x", width: 3, pad_char: "-"})).toBe("-x-")
  })
})

describe("tui_justify_zero", () => {
  test("left-pads with zeros", () => {
    expect(tui_justify_zero(4, "12")).toBe("0012")
  })
})
