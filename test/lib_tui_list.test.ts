import {describe, expect, test} from "#test-harness"

import {tui_list_string_array_comma_separated} from "../src/lib_tui_list.js"

describe("tui_list_string_array_comma_separated", () => {
  test("joins items with comma and space", () => {
    expect(tui_list_string_array_comma_separated(["a", "b", "c"])).toBe("a, b, c")
  })

  test("returns a dash for an empty array", () => {
    expect(tui_list_string_array_comma_separated([])).toBe("-")
  })

  test("returns the single item alone", () => {
    expect(tui_list_string_array_comma_separated(["solo"])).toBe("solo")
  })
})
