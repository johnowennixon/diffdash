import {describe, expect, test} from "#test-harness"

import {tui_truncate_ellipsis, tui_truncate_plain} from "../src/lib_tui_truncate.js"

describe("tui_truncate_plain", () => {
  test("slices to the requested length", () => {
    expect(tui_truncate_plain({width: 3, text: "abcdef"})).toBe("abc")
  })

  test("returns the string unchanged when truncate is false", () => {
    expect(tui_truncate_plain({width: 3, text: "abcdef", truncate: false})).toBe("abcdef")
  })

  test("returns the whole string when shorter than the limit", () => {
    expect(tui_truncate_plain({width: 10, text: "abc"})).toBe("abc")
  })
})

describe("tui_truncate_ellipsis", () => {
  test("returns the string unchanged when length is undefined", () => {
    expect(tui_truncate_ellipsis({width: undefined, text: "abcdef"})).toBe("abcdef")
  })

  test("returns the string unchanged when truncate is false", () => {
    expect(tui_truncate_ellipsis({width: 3, text: "abcdef", truncate: false})).toBe("abcdef")
  })

  test("returns the string when it fits within the limit", () => {
    expect(tui_truncate_ellipsis({width: 6, text: "abcdef"})).toBe("abcdef")
  })

  test("appends a space and ellipsis when truncating", () => {
    expect(tui_truncate_ellipsis({width: 5, text: "abcdef"})).toBe("abc …")
  })

  test("never returns more characters than the budget allows", () => {
    for (const n of [0, 1, 2, 3, 4, 5]) {
      expect(tui_truncate_ellipsis({width: n, text: "abcdefghij"}).length).toBeLessThanOrEqual(n)
    }
  })

  test("keeps just the ellipsis when the budget cannot hold the space as well", () => {
    expect(tui_truncate_ellipsis({width: 0, text: "abcdef"})).toBe("")
    expect(tui_truncate_ellipsis({width: 1, text: "abcdef"})).toBe("…")
    expect(tui_truncate_ellipsis({width: 2, text: "abcdef"})).toBe(" …")
  })
})
