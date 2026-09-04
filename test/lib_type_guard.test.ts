import {describe, expect, test} from "#test-harness"

import {
  type_guard_is_array,
  type_guard_is_boolean,
  type_guard_is_number,
  type_guard_is_object,
  type_guard_is_string,
} from "../src/lib_type_guard.js"

describe("type_guard_is_boolean", () => {
  test("accepts booleans", () => {
    expect(type_guard_is_boolean(true)).toBe(true)
    expect(type_guard_is_boolean(false)).toBe(true)
  })

  test("rejects non-booleans", () => {
    expect(type_guard_is_boolean(0)).toBe(false)
    expect(type_guard_is_boolean("true")).toBe(false)
    expect(type_guard_is_boolean(null)).toBe(false)
    expect(type_guard_is_boolean(undefined)).toBe(false)
  })
})

describe("type_guard_is_number", () => {
  test("accepts numbers including NaN", () => {
    expect(type_guard_is_number(0)).toBe(true)
    expect(type_guard_is_number(-1.5)).toBe(true)
    expect(type_guard_is_number(Number.NaN)).toBe(true)
  })

  test("rejects non-numbers", () => {
    expect(type_guard_is_number("1")).toBe(false)
    expect(type_guard_is_number(null)).toBe(false)
  })
})

describe("type_guard_is_string", () => {
  test("accepts strings", () => {
    expect(type_guard_is_string("")).toBe(true)
    expect(type_guard_is_string("abc")).toBe(true)
  })

  test("rejects non-strings", () => {
    expect(type_guard_is_string(1)).toBe(false)
    expect(type_guard_is_string(null)).toBe(false)
  })
})

describe("type_guard_is_object", () => {
  test("accepts plain objects", () => {
    expect(type_guard_is_object({})).toBe(true)
    expect(type_guard_is_object({a: 1})).toBe(true)
  })

  test("rejects arrays, null and primitives", () => {
    expect(type_guard_is_object([])).toBe(false)
    expect(type_guard_is_object(null)).toBe(false)
    expect(type_guard_is_object("x")).toBe(false)
  })
})

describe("type_guard_is_array", () => {
  test("accepts arrays", () => {
    expect(type_guard_is_array([])).toBe(true)
    expect(type_guard_is_array([1, 2])).toBe(true)
  })

  test("rejects non-arrays", () => {
    expect(type_guard_is_array({})).toBe(false)
    expect(type_guard_is_array("ab")).toBe(false)
  })
})
