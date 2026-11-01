import type {ArgString, ArgUnion, ArgVector} from "./lib_arg_type.js"
import {QUOTE_SINGLE, SPACE} from "./lib_char_punctuation.js"
import {type_guard_is_string} from "./lib_type_guard.js"

export function arg_convert_to_string(argu: ArgUnion): ArgString {
  if (type_guard_is_string(argu)) {
    return argu
  }
  return argu.join(SPACE)
}

export function arg_convert_to_vector(argu: ArgUnion): ArgVector {
  if (Array.isArray(argu)) {
    return argu
  }
  return argu.split(SPACE)
}

// Single quotes make a POSIX shell take the value literally, so the only character
// needing care is the single quote itself, which is closed, escaped and reopened.
export function arg_convert_quote_shell(value: string): string {
  return `'${value.replaceAll(QUOTE_SINGLE, String.raw`'\''`)}'`
}
