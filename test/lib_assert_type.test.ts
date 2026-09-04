import {describe, expect, test} from "#test-harness"

import {
  assert_type_boolean,
  assert_type_number,
  assert_type_object,
  assert_type_string,
} from "../src/lib_assert_type.js"

describe("assert_type_boolean", () => {
  test("returns a boolean value", () => {
    expect(assert_type_boolean(true)).toBe(true)
  })

  test("returns false unchanged", () => {
    expect(assert_type_boolean(false)).toBe(false)
  })
})

describe("assert_type_number", () => {
  test("returns a number value", () => {
    expect(assert_type_number(42)).toBe(42)
  })

  test("returns zero unchanged", () => {
    expect(assert_type_number(0)).toBe(0)
  })
})

describe("assert_type_string", () => {
  test("returns a string value", () => {
    expect(assert_type_string("hello")).toBe("hello")
  })

  test("returns empty string unchanged", () => {
    expect(assert_type_string("")).toBe("")
  })
})

describe("assert_type_object", () => {
  test("returns a plain object", () => {
    const value = {a: 1}
    expect(assert_type_object(value)).toBe(value)
  })
})
