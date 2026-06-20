import {describe, expect, test} from "bun:test"

import {char_smart_remove} from "../src/lib_char_smart.js"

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
