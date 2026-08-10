import {describe, expect, test} from "#test-harness"

import {tui_number_integer_commas, tui_number_money_format, tui_number_plain} from "../src/lib_tui_number.js"

describe("tui_number_plain", () => {
  test("returns the default none for null", () => {
    expect(tui_number_plain({num: null})).toBe("")
  })

  test("returns the supplied none for undefined", () => {
    expect(tui_number_plain({num: undefined, none: "n/a"})).toBe("n/a")
  })

  test("stringifies a number", () => {
    expect(tui_number_plain({num: 7})).toBe("7")
  })

  test("left-justifies to the requested width", () => {
    expect(tui_number_plain({num: 7, justify_left: 4})).toBe("7   ")
  })

  test("right-justifies to the requested width", () => {
    expect(tui_number_plain({num: 7, justify_right: 4})).toBe("   7")
  })

  test("right-justifies the placeholder for a missing number", () => {
    expect(tui_number_plain({num: null, none: "n/a", justify_right: 5})).toBe("  n/a")
  })
})

describe("tui_number_integer_commas", () => {
  test("rounds and groups thousands", () => {
    expect(tui_number_integer_commas(1_234_567)).toBe("1,234,567")
  })

  test("rounds a fractional value", () => {
    expect(tui_number_integer_commas(1234.6)).toBe("1,235")
  })
})

describe("tui_number_money_format", () => {
  test("formats with two decimal places and commas", () => {
    expect(tui_number_money_format(1234.5)).toBe("1,234.50")
  })

  test("zero-pads the cents", () => {
    expect(tui_number_money_format(5.05)).toBe("5.05")
  })

  test("rounds to the nearest cent", () => {
    expect(tui_number_money_format(0.999)).toBe("1.00")
  })

  test("formats a negative value with a single leading minus sign", () => {
    expect(tui_number_money_format(-1.5)).toBe("-1.50")
  })

  test("formats a negative value below one unit", () => {
    expect(tui_number_money_format(-0.5)).toBe("-0.50")
  })

  test("groups thousands in a negative value", () => {
    expect(tui_number_money_format(-1234.56)).toBe("-1,234.56")
  })

  test("rounds a negative value away from zero", () => {
    expect(tui_number_money_format(-0.005)).toBe("-0.01")
  })

  test("drops the sign when a negative value rounds away to nothing", () => {
    expect(tui_number_money_format(-0.001)).toBe("0.00")
  })
})
