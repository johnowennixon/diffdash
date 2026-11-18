import {describe, expect, test} from "#test-harness"

import {ansi_boolean, ansi_green, ansi_normal, ansi_orange, ansi_red, ansi_strip} from "../src/lib_ansi.js"
import {ESC} from "../src/lib_char_control.js"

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
    expect(ansi_strip(`${ESC}[92mokay${ESC}[39m`)).toBe("okay")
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

  test("keeps the visible text around a sequence that does not end in m", () => {
    // A pattern that assumes every sequence ends in ‘m’ runs from the clear-line code to the ‘m’ of
    // ‘more’ and swallows the text in between, which then measures three columns short
    expect(ansi_strip(`${ESC}[2Ksome text more`)).toBe("some text more")
  })

  test("removes a cursor movement sequence", () => {
    expect(ansi_strip(`${ESC}[1A${ESC}[0Gredrawn`)).toBe("redrawn")
  })

  test("measures a coloured string at its visible width", () => {
    expect(ansi_strip(ansi_green("abc")).length).toBe(3)
  })
})

describe("ansi_orange", () => {
  test("keeps the message intact once its colour is stripped", () => {
    expect(ansi_strip(ansi_orange("gitlab"))).toBe("gitlab")
  })
})

// Every test run forces colour on, so that tests about colour check real escape codes. If that ever stops, this
// fails rather than those tests passing whether or not colour was applied.
describe("the test runs", () => {
  test("colour text, because the runner forces colour on", () => {
    expect(ansi_green("go")).toBe(`${ESC}[92mgo${ESC}[39m`)
  })
})
