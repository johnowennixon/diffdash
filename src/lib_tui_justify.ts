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

export function tui_justify_left({
  width,
  text,
  ellipsis = false,
  truncate = false,
}: {
  width: number
  text: string
  ellipsis?: boolean
  truncate?: boolean
}): string {
  let justified = text

  if (ellipsis) {
    justified = tui_truncate_ellipsis({width, text: justified})
  }

  if (truncate) {
    justified = tui_truncate_plain({width, text: justified})
  }

  return justified + tui_repeat_spaces(tui_justify_padding(width, justified))
}

export function tui_justify_right({width, text}: {width: number; text: string}): string {
  return tui_repeat_spaces(tui_justify_padding(width, text)) + text
}

export function tui_justify_centre({
  width,
  text,
  pad_char = SPACE,
}: {
  width: number
  text: string
  pad_char?: string
}): string {
  const total_pad = tui_justify_padding(width, text)

  if (total_pad === 0) {
    return text
  }

  const left_pad = Math.floor(total_pad / 2)
  const right_pad = total_pad - left_pad

  return pad_char.repeat(left_pad) + text + pad_char.repeat(right_pad)
}

export function tui_justify_zero({width, text}: {width: number; text: string}): string {
  return text.padStart(width, DIGIT_0)
}
