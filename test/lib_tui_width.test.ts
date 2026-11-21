import {describe, expect, test} from "#test-harness"

import {COMBINING_ACUTE, ESC, VS16} from "../src/lib_char_control.js"
import {tui_width_columns, tui_width_truncate_ellipsis} from "../src/lib_tui_width.js"

describe("tui_width_columns", () => {
  test("counts plain text one column per character", () => {
    expect(tui_width_columns("")).toBe(0)
    expect(tui_width_columns("abc")).toBe(3)
    expect(tui_width_columns("a b")).toBe(3)
  })

  test("counts emoji as two columns whatever their code unit length", () => {
    expect(tui_width_columns("✅")).toBe(2)
    expect(tui_width_columns("🐝")).toBe(2)
    expect(tui_width_columns("🚚 Ship")).toBe(7)
  })

  test("gives an emoji variation selector cluster its base width, matching the cursor advance", () => {
    // The glyph may paint two columns, but terminals advance the cursor by wcwidth, which
    // ignores U+FE0F, and layout must follow the cursor.
    expect(tui_width_columns(`✏${VS16}`)).toBe(1) // ✏️
    expect(tui_width_columns(`♻${VS16}`)).toBe(1) // ♻️
    expect(tui_width_columns(`⏏${VS16}`)).toBe(1) // ⏏️
  })

  test("counts a flag as two columns", () => {
    expect(tui_width_columns("🇬🇧")).toBe(2)
  })

  test("counts East Asian wide characters as two columns each", () => {
    expect(tui_width_columns("日本")).toBe(4)
  })

  test("counts a combining mark cluster as one column", () => {
    expect(tui_width_columns(`e${COMBINING_ACUTE}`)).toBe(1) // é
  })

  test("ignores ANSI colour codes", () => {
    expect(tui_width_columns(`${ESC}[92mokay${ESC}[39m`)).toBe(4)
  })
})

describe("tui_width_truncate_ellipsis", () => {
  test("leaves text alone when it fits or truncation is off", () => {
    expect(tui_width_truncate_ellipsis({width: 5, text: "abc"})).toBe("abc")
    expect(tui_width_truncate_ellipsis({width: undefined, text: "abcdef"})).toBe("abcdef")
    expect(tui_width_truncate_ellipsis({width: 3, text: "abcdef", truncate: false})).toBe("abcdef")
  })

  test("cuts to the column budget and appends the ellipsis suffix", () => {
    expect(tui_width_truncate_ellipsis({width: 5, text: "abcdef"})).toBe("abc …")
  })

  test("never splits a wide character, padding the spare column so the ellipsis stays flush", () => {
    // Four check marks are eight columns; a budget of five leaves three for text, which only
    // holds one whole check mark, so a space pads the spare column rather than overflowing.
    expect(tui_width_truncate_ellipsis({width: 5, text: "✅✅✅✅"})).toBe("✅  …")
    expect(tui_width_truncate_ellipsis({width: 6, text: "日本語です"})).toBe("日本 …")
  })

  test("pads over a cut falling on a space so the ellipsis stays flush", () => {
    expect(tui_width_truncate_ellipsis({width: 6, text: "abc def"})).toBe("abc  …")
  })

  test("degrades to a bare ellipsis when the budget cannot hold the suffix", () => {
    expect(tui_width_truncate_ellipsis({width: 1, text: "abcdef"})).toBe("…")
    expect(tui_width_truncate_ellipsis({width: 0, text: "abcdef"})).toBe("")
  })
})
