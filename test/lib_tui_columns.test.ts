import {describe, expect, test} from "#test-harness"

import {ansi_green} from "../src/lib_ansi.js"
import {SPACES_2, tui_columns_align_labels} from "../src/lib_tui_columns.js"

describe("SPACES_2", () => {
  test("is two spaces", () => {
    expect(SPACES_2).toBe("  ")
  })
})

describe("tui_columns_align_labels", () => {
  test("starts every value in the column past the widest label and the separator", () => {
    const rows = [
      {label: "Count of errors", value: "3"},
      {label: "Count of other responses", value: "12"},
    ]

    expect(tui_columns_align_labels({rows, separator: " = "})).toEqual([
      "Count of errors          = 3",
      "Count of other responses = 12",
    ])
  })

  test("keeps a colon that belongs to the label next to it", () => {
    const rows = [
      {label: "Seconds:", value: "4"},
      {label: "Output tokens:", value: "500"},
    ]

    expect(tui_columns_align_labels({rows, separator: " "})).toEqual(["Seconds:       4", "Output tokens: 500"])
  })

  test("measures a coloured label by its visible width", () => {
    const rows = [
      {label: ansi_green("ab"), value: "1"},
      {label: "abcd", value: "2"},
    ]

    expect(tui_columns_align_labels({rows, separator: " = "})).toEqual([`${ansi_green("ab")}   = 1`, "abcd = 2"])
  })

  test("returns no lines for no rows", () => {
    expect(tui_columns_align_labels({rows: [], separator: " = "})).toEqual([])
  })
})
