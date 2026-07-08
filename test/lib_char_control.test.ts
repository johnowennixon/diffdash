import {describe, expect, test} from "#test-harness"

import {char_control_invisible_remove} from "../src/lib_char_control.js"

describe("char_control_invisible_remove", () => {
  test("strips a left-to-right override", () => {
    expect(char_control_invisible_remove("+52 \u{202D}(834)")).toBe("+52 (834)")
  })

  test("strips a zero-width space", () => {
    expect(char_control_invisible_remove("a\u{200B}b")).toBe("ab")
  })

  test("strips a byte-order mark", () => {
    expect(char_control_invisible_remove("\u{FEFF}hello")).toBe("hello")
  })

  test("strips a soft hyphen", () => {
    expect(char_control_invisible_remove("co\u{00AD}operate")).toBe("cooperate")
  })

  test("leaves plain text unchanged", () => {
    expect(char_control_invisible_remove("plain text")).toBe("plain text")
  })

  test("returns empty string for empty input", () => {
    expect(char_control_invisible_remove("")).toBe("")
  })
})
