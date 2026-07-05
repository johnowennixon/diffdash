import {describe, expect, test} from "#test-harness"

import {ansi_boolean, ansi_green, ansi_normal, ansi_red, ansi_strip} from "../src/lib_ansi.js"

describe("ansi_normal", () => {
  test("returns the message unchanged", () => {
    expect(ansi_normal("hello")).toBe("hello")
  })

  test("returns empty string unchanged", () => {
    expect(ansi_normal("")).toBe("")
  })
})

describe("ansi_boolean", () => {
  test("returns the green colourizer for true", () => {
    expect(ansi_boolean(true)).toBe(ansi_green)
  })

  test("returns the red colourizer for false", () => {
    expect(ansi_boolean(false)).toBe(ansi_red)
  })
})

describe("ansi_strip", () => {
  test("removes a colour escape sequence", () => {
    expect(ansi_strip("[92mokay[39m")).toBe("okay")
  })

  test("leaves plain text unchanged", () => {
    expect(ansi_strip("plain text")).toBe("plain text")
  })

  test("strips the wrapping applied by a colourizer", () => {
    expect(ansi_strip(ansi_red("danger"))).toBe("danger")
  })

  test("returns empty string for empty input", () => {
    expect(ansi_strip("")).toBe("")
  })
})
