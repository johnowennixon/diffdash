import {describe, expect, test} from "#test-harness"

import {enabled_from_string} from "../src/lib_enabled.js"

describe("enabled_from_string", () => {
  test('treats "1" as true and "0" as false', () => {
    expect(enabled_from_string("1")).toBe(true)
    expect(enabled_from_string("0")).toBe(false)
  })

  test("treats TRUE and ENABLED as true regardless of case", () => {
    expect(enabled_from_string("true")).toBe(true)
    expect(enabled_from_string("True")).toBe(true)
    expect(enabled_from_string("ENABLED")).toBe(true)
    expect(enabled_from_string("enabled")).toBe(true)
  })

  test("treats FALSE and DISABLED as false regardless of case", () => {
    expect(enabled_from_string("false")).toBe(false)
    expect(enabled_from_string("DISABLED")).toBe(false)
  })

  test("returns the default for undefined and null", () => {
    expect(enabled_from_string(undefined)).toBe(false)
    expect(enabled_from_string(null)).toBe(false)
    expect(enabled_from_string(undefined, {default: true})).toBe(true)
    expect(enabled_from_string(null, {default: true})).toBe(true)
  })

  test("returns the default for unrecognised values", () => {
    expect(enabled_from_string("maybe")).toBe(false)
    expect(enabled_from_string("maybe", {default: true})).toBe(true)
  })
})
