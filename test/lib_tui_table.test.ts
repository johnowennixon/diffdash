import {afterAll, beforeAll, describe, expect, spyOn, test} from "#test-harness"

import * as abort from "../src/lib_abort.js"
import {ansi_bold, ansi_strip} from "../src/lib_ansi.js"
import {LF} from "../src/lib_char_control.js"
import {
  LEFT,
  RIGHT,
  TUI_TABLE_STYLE_BOXED,
  TUI_TABLE_STYLE_COMPACT,
  TUI_TABLE_STYLE_PLAIN,
  TuiTable,
} from "../src/lib_tui_table.js"

class TuiTableTestAbort extends Error {}

function tui_table_test_rows(table: TuiTable): string {
  table.push(["alpha", "1"])
  table.push(["b", "1,234"])
  return ansi_strip(table.toString())
}

function tui_table_test_fitted(columns: number | undefined): Array<string> {
  const table = new TuiTable({headings: ["Key", "Title"], style: TUI_TABLE_STYLE_PLAIN})
  table.push(["A-1", "a long title here"])
  table.push(["A-22", "short"])
  return table.to_lines_fitted({columns}).map(ansi_strip)
}

describe("TuiTable", () => {
  test("draws a line between every row when boxed", () => {
    const table = new TuiTable({headings: ["Name", "Count"], style: TUI_TABLE_STYLE_BOXED})

    expect(tui_table_test_rows(table).split(LF)).toEqual([
      "┌───────┬───────┐",
      "│ Name  │ Count │",
      "├───────┼───────┤",
      "│ alpha │ 1     │",
      "├───────┼───────┤",
      "│ b     │ 1,234 │",
      "└───────┴───────┘",
    ])
  })

  test("draws lines only around the heading and the table when compact", () => {
    const table = new TuiTable({headings: ["Name", "Count"], style: TUI_TABLE_STYLE_COMPACT})

    expect(tui_table_test_rows(table).split(LF)).toEqual([
      "┌───────┬───────┐",
      "│ Name  │ Count │",
      "├───────┼───────┤",
      "│ alpha │ 1     │",
      "│ b     │ 1,234 │",
      "└───────┴───────┘",
    ])
  })

  test("separates the columns by two spaces alone when plain, with nothing trailing", () => {
    const table = new TuiTable({headings: ["Name", "Count"], style: TUI_TABLE_STYLE_PLAIN})

    expect(tui_table_test_rows(table).split(LF)).toEqual(["Name   Count", "alpha  1", "b      1,234"])
  })

  test("gives the same text as separate lines", () => {
    const table = new TuiTable({headings: ["Name", "Count"], style: TUI_TABLE_STYLE_PLAIN})
    table.push(["alpha", "1"])

    expect(table.to_lines().map(ansi_strip)).toEqual(["Name   Count", "alpha  1"])
  })

  test("leaves out the heading row when there are no headings", () => {
    const table = new TuiTable({headings: null, alignments: [LEFT, RIGHT], style: TUI_TABLE_STYLE_PLAIN})

    expect(tui_table_test_rows(table).split(LF)).toEqual(["alpha      1", "b      1,234"])
  })

  test("draws a boxed table without a heading row", () => {
    const table = new TuiTable({headings: null, alignments: [LEFT, LEFT], style: TUI_TABLE_STYLE_BOXED})

    expect(tui_table_test_rows(table).split(LF)).toEqual([
      "┌───────┬───────┐",
      "│ alpha │ 1     │",
      "├───────┼───────┤",
      "│ b     │ 1,234 │",
      "└───────┴───────┘",
    ])
  })

  test("needs alignments when there are no headings", () => {
    // @ts-expect-error -- without headings, the alignments give the number of columns
    expect(() => new TuiTable({headings: null, style: TUI_TABLE_STYLE_PLAIN})).toThrow()
  })

  test("aligns a column right when asked", () => {
    const table = new TuiTable({headings: ["Name", "Count"], alignments: [LEFT, RIGHT], style: TUI_TABLE_STYLE_PLAIN})

    expect(tui_table_test_rows(table).split(LF)).toEqual(["Name   Count", "alpha      1", "b      1,234"])
  })

  test("makes every heading bold", () => {
    const table = new TuiTable({headings: ["Name", "Count"], style: TUI_TABLE_STYLE_PLAIN})

    expect(table.toString()).toBe(`${ansi_bold("Name")}  ${ansi_bold("Count")}`)
  })

  test("measures a coloured field by its visible width", () => {
    const table = new TuiTable({headings: ["Name", "Count"], style: TUI_TABLE_STYLE_PLAIN})
    table.push([ansi_bold("ab"), "1"])
    table.push(["abcdef", "2"])

    expect(ansi_strip(table.toString()).split(LF)).toEqual(["Name    Count", "ab      1", "abcdef  2"])
  })

  describe("to_lines_fitted", () => {
    test("cuts the last column with an ellipsis so that every row fits", () => {
      expect(tui_table_test_fitted(16)).toEqual(["Key   Title", "A-1   a long t …", "A-22  short"])
    })

    test("leaves the table whole when every row already fits", () => {
      expect(tui_table_test_fitted(80)).toEqual(["Key   Title", "A-1   a long title here", "A-22  short"])
    })

    test("leaves the table whole when there is no width", () => {
      expect(tui_table_test_fitted(undefined)).toEqual(["Key   Title", "A-1   a long title here", "A-22  short"])
    })
  })

  describe("with mismatched lengths", () => {
    let abort_spy: ReturnType<typeof spyOn>

    beforeAll(() => {
      abort_spy = spyOn(abort, "abort_with_error").mockImplementation(() => {
        throw new TuiTableTestAbort()
      })
    })

    afterAll(() => {
      abort_spy.mockRestore()
    })

    test("stops when the alignments do not match the headings", () => {
      expect(
        () => new TuiTable({headings: ["Name", "Count"], alignments: [LEFT], style: TUI_TABLE_STYLE_PLAIN}),
      ).toThrow(TuiTableTestAbort)
    })

    test("stops when a row does not match the headings", () => {
      const table = new TuiTable({headings: ["Name", "Count"], style: TUI_TABLE_STYLE_PLAIN})

      expect(() => table.push(["alpha"])).toThrow(TuiTableTestAbort)
    })

    test("stops when a row does not match the alignments of a table without headings", () => {
      const table = new TuiTable({headings: null, alignments: [LEFT, RIGHT], style: TUI_TABLE_STYLE_PLAIN})

      expect(() => table.push(["alpha", "1", "extra"])).toThrow(TuiTableTestAbort)
    })

    test("stops when a table with borders is to be fitted to a width", () => {
      const table = new TuiTable({headings: ["Name", "Count"], style: TUI_TABLE_STYLE_BOXED})

      expect(() => table.to_lines_fitted({columns: 40})).toThrow(TuiTableTestAbort)
    })
  })
})
