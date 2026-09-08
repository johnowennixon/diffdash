import {EMPTY} from "./lib_char_empty.js"

export const BS = "\b"
export const COMBINING_ACUTE = "\u{0301}" // combining acute accent (places an acute accent on the preceding character)
export const CR = "\r"
export const ESC = "\u{001B}"
export const FF = "\f"
export const LF = "\n"
export const NUL = "\0"
export const RS = "\u{001E}" // record separator
export const TAB = "\t"
export const VS16 = "\u{FE0F}" // variation selector 16 (requests emoji presentation of the preceding character)
export const VT = "\v"

// Zero-width and bidirectional formatting characters that should never appear in stored data:
// soft hyphen, zero-width space and joiners, directional marks, embeddings, overrides and
// isolates, the word joiner, and the byte-order mark
const INVISIBLE_PATTERN = /[\u{00AD}\u{200B}-\u{200F}\u{202A}-\u{202E}\u{2060}\u{2066}-\u{2069}\u{FEFF}]/gu

export function char_control_invisible_remove(text: string): string {
  return text.replaceAll(INVISIBLE_PATTERN, EMPTY)
}
