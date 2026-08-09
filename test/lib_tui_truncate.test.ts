import {describe, expect, test} from "#test-harness"

import {tui_truncate_ellipsis, tui_truncate_plain} from "../src/lib_tui_truncate.js"

describe("tui_truncate_plain", () => {
  test("slices to the requested length", () => {
    expect(tui_truncate_plain(3, "abcdef")).toBe("abc")
  })

  test("returns the string unchanged when truncate is false", () => {
    expect(tui_truncate_plain(3, "abcdef", false)).toBe("abcdef")
  })

  test("returns the whole string when shorter than the limit", () => {
    expect(tui_truncate_plain(10, "abc")).toBe("abc")
  })
})

describe("tui_truncate_ellipsis", () => {
  test("returns the string unchanged when length is undefined", () => {
    expect(tui_truncate_ellipsis(undefined, "abcdef")).toBe("abcdef")
  })

  test("returns the string unchanged when truncate is false", () => {
    expect(tui_truncate_ellipsis(3, "abcdef", false)).toBe("abcdef")
  })

  test("returns the string when it fits within the limit", () => {
    expect(tui_truncate_ellipsis(6, "abcdef")).toBe("abcdef")
  })

  test("appends a space and ellipsis when truncating", () => {
    expect(tui_truncate_ellipsis(5, "abcdef")).toBe("abc …")
  })

  test("never returns more characters than the budget allows", () => {
    for (const n of [0, 1, 2, 3, 4, 5]) {
      expect(tui_truncate_ellipsis(n, "abcdefghij").length).toBeLessThanOrEqual(n)
    }
  })

  test("keeps just the ellipsis when the budget cannot hold the space as well", () => {
    expect(tui_truncate_ellipsis(0, "abcdef")).toBe("")
    expect(tui_truncate_ellipsis(1, "abcdef")).toBe("…")
    expect(tui_truncate_ellipsis(2, "abcdef")).toBe(" …")
  })
})
