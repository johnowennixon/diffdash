import {describe, expect, test} from "#test-harness"

import {ansi_green, ansi_strip} from "../src/lib_ansi.js"

import {tui_justify_centre, tui_justify_left, tui_justify_right, tui_justify_zero} from "../src/lib_tui_justify.js"

describe("tui_justify_left", () => {
  test("pads on the right to the requested width", () => {
    expect(tui_justify_left({width: 5, text: "ab"})).toBe("ab   ")
  })

  test("leaves longer strings unchanged without truncation", () => {
    expect(tui_justify_left({width: 2, text: "abcd"})).toBe("abcd")
  })

  test("truncates plainly when truncate is set", () => {
    expect(tui_justify_left({width: 2, text: "abcd", ellipsis: false, truncate: true})).toBe("ab")
  })

  test("truncates with ellipsis when ellipsis is set", () => {
    expect(tui_justify_left({width: 4, text: "abcdef", ellipsis: true})).toBe("ab …")
  })
})

describe("tui_justify_right", () => {
  test("pads on the left to the requested width", () => {
    expect(tui_justify_right({width: 5, text: "ab"})).toBe("   ab")
  })
})

describe("tui_justify_centre", () => {
  test("centres a short line with even padding", () => {
    expect(tui_justify_centre({text: "ab", width: 6})).toBe("  ab  ")
  })

  test("gives the extra pad to the right when uneven", () => {
    expect(tui_justify_centre({text: "ab", width: 5})).toBe(" ab  ")
  })

  test("returns the line unchanged when it is at least as wide", () => {
    expect(tui_justify_centre({text: "abcd", width: 4})).toBe("abcd")
  })

  test("uses the supplied pad character", () => {
    expect(tui_justify_centre({text: "x", width: 3, pad_char: "-"})).toBe("-x-")
  })
})

describe("tui_justify_zero", () => {
  test("left-pads with zeros", () => {
    expect(tui_justify_zero({width: 4, text: "12"})).toBe("0012")
  })
})

describe("justifying coloured text", () => {
  const green = ansi_green("abc")

  test("pads to the visible width, ignoring the colour codes", () => {
    expect(ansi_strip(tui_justify_left({width: 6, text: green}))).toBe("abc   ")
    expect(ansi_strip(tui_justify_right({width: 6, text: green}))).toBe("   abc")
  })

  test("centres on the visible width", () => {
    expect(ansi_strip(tui_justify_centre({text: green, width: 7}))).toBe("  abc  ")
  })

  test("keeps the colour codes in the result", () => {
    expect(tui_justify_left({width: 6, text: green})).toBe(`${green}   `)
  })

  test("leaves coloured text at or over the width alone", () => {
    expect(tui_justify_left({width: 3, text: green})).toBe(green)
    expect(tui_justify_centre({text: green, width: 3})).toBe(green)
  })
})
