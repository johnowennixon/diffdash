import {EMPTY} from "./lib_char_empty.js"
import {DASH, DOT} from "./lib_char_punctuation.js"
import {tui_justify_left, tui_justify_right, tui_justify_zero} from "./lib_tui_justify.js"

export function tui_number_plain({
  num,
  none = EMPTY,
  justify_left,
  justify_right,
}: {
  num: number | null | undefined
  none?: string | undefined
  justify_left?: number | undefined
  justify_right?: number | undefined
}): string {
  let str = num === null || num === undefined ? none : num.toString()

  if (justify_left !== undefined) {
    str = tui_justify_left({width: justify_left, text: str})
  }

  if (justify_right !== undefined) {
    str = tui_justify_right({width: justify_right, text: str})
  }

  return str
}

export function tui_number_integer_commas(n: number): string {
  // Pinned to en-GB so the comma grouping does not depend on the host's locale
  return Math.round(n).toLocaleString("en-GB")
}

// The magnitude is formatted and the sign put back afterwards. Splitting a negative total directly would
// leave Math.floor rounding away from zero while the remainder stayed negative, giving “-2.-50” for -1.5.
export function tui_number_money_format(value: number): string {
  const rounded = Math.round(Math.abs(value) * 100)

  const units = Math.floor(rounded / 100)
  const cents = rounded % 100

  // A value that rounds away to nothing is not worth a minus sign
  const sign = value < 0 && rounded > 0 ? DASH : EMPTY

  return sign + tui_number_integer_commas(units) + DOT + tui_justify_zero({width: 2, text: cents.toString()})
}
