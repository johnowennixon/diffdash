import {ansi_strip} from "./lib_ansi.js"
import {DIGIT_0} from "./lib_char_digit.js"
import {SPACE} from "./lib_char_punctuation.js"
import {tui_repeat_spaces} from "./lib_tui_repeat.js"
import {tui_truncate_ellipsis, tui_truncate_plain} from "./lib_tui_truncate.js"

// Colour codes take no columns on screen but do count towards a string's length, so padEnd on a
// coloured string pads by too little. Measuring the stripped text keeps columns lined up, and
// matches how lib_tui_columns measures. Truncation still cuts by raw index, so truncating a
// coloured string can split an escape sequence.
function tui_justify_padding(width: number, s: string): number {
  return Math.max(0, width - ansi_strip(s).length)
}

export function tui_justify_left(n: number, s: string, ellipsis = false, truncate = false): string {
  let justified = s

  if (ellipsis) {
    justified = tui_truncate_ellipsis(n, justified)
  }

  if (truncate) {
    justified = tui_truncate_plain(n, justified)
  }

  return justified + tui_repeat_spaces(tui_justify_padding(n, justified))
}

export function tui_justify_right(n: number, s: string): string {
  return tui_repeat_spaces(tui_justify_padding(n, s)) + s
}

export function tui_justify_centre({
  line,
  width,
  pad_char = SPACE,
}: {
  line: string
  width: number
  pad_char?: string
}): string {
  const total_pad = tui_justify_padding(width, line)

  if (total_pad === 0) {
    return line
  }

  const left_pad = Math.floor(total_pad / 2)
  const right_pad = total_pad - left_pad

  return pad_char.repeat(left_pad) + line + pad_char.repeat(right_pad)
}

export function tui_justify_zero(n: number, s: string): string {
  return s.padStart(n, DIGIT_0)
}
