import {ansi_strip} from "./lib_ansi.js"
import {tui_justify_left} from "./lib_tui_justify.js"
import {tui_repeat_spaces} from "./lib_tui_repeat.js"

// The gap between two columns of text, and the indent of a line nested under another
export const SPACES_2 = tui_repeat_spaces(2)

export type TuiColumnsLabelRow = {label: string; value: string}

// Every value starts in the same column, just past the widest label and the separator, so the alignment follows the
// labels rather than being typed into them. The width is measured as tui_justify_left measures it, ignoring colour.
export function tui_columns_align_labels({
  rows,
  separator,
}: {
  rows: Array<TuiColumnsLabelRow>
  separator: string
}): Array<string> {
  const width = Math.max(0, ...rows.map((row) => ansi_strip(row.label).length))

  return rows.map((row) => tui_justify_left({width, text: row.label}) + separator + row.value)
}
