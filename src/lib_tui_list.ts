import {COMMA, DASH, SPACE} from "./lib_char_punctuation.js"

export function tui_list_string_array_comma_separated(s: Array<string>): string {
  return s.length > 0 ? s.join(COMMA + SPACE) : DASH
}
