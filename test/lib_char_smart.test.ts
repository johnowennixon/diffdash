import {describe, expect, test} from "#test-harness"

import {char_smart_dash_to_hyphen, char_smart_remove} from "../src/lib_char_smart.js"

describe("char_smart_remove", () => {
  test("replaces smart double quotes with straight double quotes", () => {
    expect(char_smart_remove("“hello”")).toBe('"hello"')
  })

  test("replaces smart single quotes with straight single quotes", () => {
    expect(char_smart_remove("‘hello’")).toBe("'hello'")
  })

  test("replaces a mix of smart quotes", () => {
    expect(char_smart_remove("“it’s ‘good’”")).toBe("\"it's 'good'\"")
  })

  test("leaves text without smart quotes unchanged", () => {
    expect(char_smart_remove("plain text")).toBe("plain text")
  })

  test("returns empty string for empty input", () => {
    expect(char_smart_remove("")).toBe("")
  })
})

describe("char_smart_dash_to_hyphen", () => {
  test("replaces an en-dash with a hyphen", () => {
    expect(char_smart_dash_to_hyphen("1745\u{2013}1833")).toBe("1745-1833")
  })

  test("replaces an em-dash with a hyphen", () => {
    expect(char_smart_dash_to_hyphen("before\u{2014}after")).toBe("before-after")
  })

  test("replaces a non-breaking hyphen with a hyphen", () => {
    expect(char_smart_dash_to_hyphen("auto\u{2011}commit")).toBe("auto-commit")
  })

  test("replaces a mix of en-dashes, em-dashes and non-breaking hyphens", () => {
    expect(char_smart_dash_to_hyphen("a\u{2013}b\u{2014}c\u{2011}d")).toBe("a-b-c-d")
  })

  test("leaves plain hyphens and text unchanged", () => {
    expect(char_smart_dash_to_hyphen("plain-text")).toBe("plain-text")
  })

  test("returns empty string for empty input", () => {
    expect(char_smart_dash_to_hyphen("")).toBe("")
  })
})
