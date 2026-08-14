import {describe, expect, test} from "#test-harness"

import {parse_float, parse_float_or_undefined, parse_int, parse_int_or_undefined} from "../src/lib_parse_number.js"

describe("parse_int", () => {
  test("parses a base-10 integer", () => {
    expect(parse_int("42")).toBe(42)
  })

  test("ignores trailing non-digits", () => {
    expect(parse_int("17px")).toBe(17)
  })

  test("returns NaN for non-numeric input", () => {
    expect(Number.isNaN(parse_int("abc"))).toBe(true)
  })
})

describe("parse_float", () => {
  test("parses a decimal", () => {
    expect(parse_float("3.5")).toBe(3.5)
  })

  test("returns NaN for empty string", () => {
    expect(Number.isNaN(parse_float(""))).toBe(true)
  })
})

describe("parse_int_or_undefined", () => {
  test("returns undefined for undefined", () => {
    expect(parse_int_or_undefined(undefined)).toBeUndefined()
  })

  test("returns undefined for null", () => {
    expect(parse_int_or_undefined(null)).toBeUndefined()
  })

  test("returns undefined for empty string", () => {
    expect(parse_int_or_undefined("")).toBeUndefined()
  })

  test("parses a value otherwise", () => {
    expect(parse_int_or_undefined("9")).toBe(9)
  })

  test("returns undefined rather than NaN for non-numeric input", () => {
    expect(parse_int_or_undefined("abc")).toBeUndefined()
  })
})

describe("parse_float_or_undefined", () => {
  test("returns undefined for empty string", () => {
    expect(parse_float_or_undefined("")).toBeUndefined()
  })

  test("returns undefined for null", () => {
    expect(parse_float_or_undefined(null)).toBeUndefined()
  })

  test("parses a value otherwise", () => {
    expect(parse_float_or_undefined("2.5")).toBe(2.5)
  })

  test("returns undefined rather than NaN for non-numeric input", () => {
    expect(parse_float_or_undefined("abc")).toBeUndefined()
  })
})
