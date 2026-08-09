import {ELLIPSIS, SPACE} from "./lib_char_punctuation.js"

export function tui_truncate_plain({
  width,
  text,
  truncate = true,
}: {
  width: number
  text: string
  truncate?: boolean
}): string {
  return truncate ? text.slice(0, width) : text
}

export function tui_truncate_ellipsis({
  width,
  text,
  truncate = true,
}: {
  width: number | undefined
  text: string
  truncate?: boolean
}): string {
  if (width === undefined || !truncate) {
    return text.slice()
  }

  if (text.length <= width) {
    return text.slice()
  }

  // The suffix needs two columns of its own, so a narrower budget can hold nothing but the ellipsis
  const suffix = SPACE + ELLIPSIS

  if (width < suffix.length) {
    return ELLIPSIS.slice(0, width)
  }

  return text.slice(0, width - suffix.length) + suffix
}
