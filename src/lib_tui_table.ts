import type {CharName, HorizontalAlignment, Table, TableConstructorOptions} from "cli-table3"
import cli_table3 from "cli-table3"

import {abort_with_error} from "./lib_abort.js"
import {ansi_bold} from "./lib_ansi.js"
import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {tui_repeat_spaces} from "./lib_tui_repeat.js"

export type {HorizontalAlignment} from "cli-table3"

export const LEFT: HorizontalAlignment = "left"
export const CENTER: HorizontalAlignment = "center"
export const RIGHT: HorizontalAlignment = "right"

// Boxed draws a line between every row, compact draws lines only around the heading and the table, and plain draws
// no lines at all, separating the columns by spaces alone.
export const TUI_TABLE_STYLE_BOXED = "boxed"
export const TUI_TABLE_STYLE_COMPACT = "compact"
export const TUI_TABLE_STYLE_PLAIN = "plain"

export type TuiTableStyle = typeof TUI_TABLE_STYLE_BOXED | typeof TUI_TABLE_STYLE_COMPACT | typeof TUI_TABLE_STYLE_PLAIN

const TUI_TABLE_PLAIN_GAP = 2

const TUI_TABLE_PLAIN_CHAR_NAMES: Array<CharName> = [
  "top",
  "top-mid",
  "top-left",
  "top-right",
  "bottom",
  "bottom-mid",
  "bottom-left",
  "bottom-right",
  "left",
  "left-mid",
  "mid",
  "mid-mid",
  "right",
  "right-mid",
]

function tui_table_options_plain(): TableConstructorOptions {
  const chars: Partial<Record<CharName, string>> = {middle: tui_repeat_spaces(TUI_TABLE_PLAIN_GAP)}

  for (const char_name of TUI_TABLE_PLAIN_CHAR_NAMES) {
    chars[char_name] = EMPTY
  }

  // The border colour is turned off, or every gap between columns would carry escape codes
  return {chars, style: {"head": [], "border": [], "compact": true, "padding-left": 0, "padding-right": 0}}
}

// Each entry makes a fresh object, because the constructor goes on to add the headings and alignments to it
const TUI_TABLE_OPTIONS: Record<TuiTableStyle, () => TableConstructorOptions> = {
  [TUI_TABLE_STYLE_BOXED]: () => ({style: {head: [], compact: false}}),
  [TUI_TABLE_STYLE_COMPACT]: () => ({style: {head: [], compact: true}}),
  [TUI_TABLE_STYLE_PLAIN]: tui_table_options_plain,
}

// A table without a heading row has no headings to count its columns, so its alignments are required instead
export type TuiTableOptions = (
  | {headings: Array<string>; alignments?: Array<HorizontalAlignment>}
  | {headings: null; alignments: Array<HorizontalAlignment>}
) & {style: TuiTableStyle}

export class TuiTable {
  private table: Table
  private columns_total: number
  private style: TuiTableStyle

  constructor(options: TuiTableOptions) {
    const {alignments, style} = options

    const constructor_options = TUI_TABLE_OPTIONS[style]()

    this.style = style

    if (options.headings === null) {
      this.columns_total = options.alignments.length
    } else {
      constructor_options.head = options.headings.map((heading) => ansi_bold(heading))
      this.columns_total = options.headings.length

      if (alignments !== undefined && alignments.length !== this.columns_total) {
        abort_with_error(
          `length of alignments (${alignments.length}) must match length of headings (${this.columns_total})`,
        )
      }
    }

    if (alignments !== undefined) {
      constructor_options.colAligns = alignments
    }

    this.table = new cli_table3(constructor_options)
  }

  push(row: Array<string>): void {
    if (row.length !== this.columns_total) {
      abort_with_error(`length of row (${row.length}) must match the number of columns (${this.columns_total})`)
    }

    this.table.push(row)
  }

  toString(): string {
    const text = this.table.toString()

    if (this.style !== TUI_TABLE_STYLE_PLAIN) {
      return text
    }

    // A plain table has no right-hand border, so the padding of a short last field would be left trailing
    return text
      .split(LF)
      .map((line) => line.trimEnd())
      .join(LF)
  }

  to_lines(): Array<string> {
    return this.toString().split(LF)
  }
}
