import {describe, expect, test} from "#test-harness"

import {error_get_message, error_get_text} from "../src/lib_error.js"

describe("error_get_text", () => {
  test("formats a plain Error as name and message", () => {
    expect(error_get_text(new Error("boom"))).toBe("Error: boom")
  })

  test("formats a TypeError with its own name", () => {
    expect(error_get_text(new TypeError("bad type"))).toBe("TypeError: bad type")
  })

  test("stringifies a non-Error value", () => {
    expect(error_get_text("just a string")).toBe("just a string")
  })

  test("stringifies a number", () => {
    expect(error_get_text(42)).toBe("42")
  })
})

describe("error_get_message", () => {
  test("returns just the message for a plain Error", () => {
    expect(error_get_message(new Error("boom"))).toBe("boom")
  })

  test("prefixes the name for a non-plain Error", () => {
    expect(error_get_message(new TypeError("bad type"))).toBe("TypeError: bad type")
  })

  test("returns only the first line of a multiline message", () => {
    expect(error_get_message(new Error("first\nsecond"))).toBe("first")
  })

  test("returns the fallback when the message is empty", () => {
    const empty_error = new Error("placeholder")
    empty_error.message = ""
    expect(error_get_message(empty_error)).toBe("Blank Error")
  })

  test("stringifies a non-Error value", () => {
    expect(error_get_message("plain text")).toBe("plain text")
  })
})
