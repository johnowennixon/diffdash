import {ELLIPSIS, SPACE} from "./lib_char_punctuation.js"

export function tui_truncate_plain(n: number, s: string, truncate = true): string {
  return truncate ? s.slice(0, n) : s
}

export function tui_truncate_ellipsis(n: number | undefined, s: string, truncate = true): string {
  if (n === undefined || !truncate) {
    return s.slice()
  }

  if (s.length <= n) {
    return s.slice()
  }

  // The suffix needs two columns of its own, so a narrower budget can hold nothing but the ellipsis
  const suffix = SPACE + ELLIPSIS

  if (n < suffix.length) {
    return ELLIPSIS.slice(0, n)
  }

  return s.slice(0, n - suffix.length) + suffix
}
