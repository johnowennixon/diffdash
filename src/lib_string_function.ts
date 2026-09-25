import {abort_with_error} from "./lib_abort.js"
import {EMPTY} from "./lib_char_empty.js"
import {ASTERISK, BACKSLASH, DOLLAR, DOT, HAT, QUESTION, SPACE, UNDERSCORE} from "./lib_char_punctuation.js"
import type {StringMap, StringObject, StringReplacer} from "./lib_string_types.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

// Everything in the Unicode ‘Other’ and ‘Separator’ categories bar the plain space, matching Python’s str.isprintable
const UNPRINTABLE_PATTERN = /[\p{C}\p{Z}]/gu

const SUBSTITUTE_LOWEST = 32
const SUBSTITUTE_HIGHEST = 127

export function string_sorter_locale(lhs: string, rhs: string): number {
  return lhs.localeCompare(rhs)
}

// Orders by code point rather than collation, so ASCII upper case sorts before lower case
export function string_sorter_codepoint(lhs: string, rhs: string): number {
  return lhs < rhs ? -1 : lhs > rhs ? 1 : 0
}

// Orders by code point of the lowercased strings, matching Python’s key=str.lower
export function string_sorter_lower(lhs: string, rhs: string): number {
  return string_sorter_codepoint(lhs.toLowerCase(), rhs.toLowerCase())
}

export function string_to_printable(str: string): string {
  return str.replaceAll(UNPRINTABLE_PATTERN, (c) => (c === SPACE ? c : EMPTY))
}

export function string_to_substituted(str: string): string {
  return Array.from(str, (c) => {
    const code = c.codePointAt(0) ?? 0

    return code >= SUBSTITUTE_LOWEST && code <= SUBSTITUTE_HIGHEST ? c : QUESTION
  }).join(EMPTY)
}

const SNAKE_COMBINING_MARK_PATTERN = /\p{M}/gu
const SNAKE_SEPARATOR_PATTERN = /[^\da-z]+/g
// The separator pass has already collapsed every run of underscores, so each edge holds at most one
const SNAKE_EDGE_PATTERN = /^_|_$/g

// A title reduced to lowercase ASCII letters and digits joined by single underscores, for use as a
// file name. Accents are dropped rather than the letters they sit on, so ‘Café’ gives ‘cafe’. Different
// titles can give the same result, and a title of nothing but punctuation gives the empty string, so a
// caller naming files this way has to check for both.
export function string_to_snake_slug(str: string): string {
  return str
    .normalize("NFKD")
    .replaceAll(SNAKE_COMBINING_MARK_PATTERN, EMPTY)
    .toLowerCase()
    .replaceAll(SNAKE_SEPARATOR_PATTERN, UNDERSCORE)
    .replaceAll(SNAKE_EDGE_PATTERN, EMPTY)
}

export function string_matches_prefix_filter({
  value,
  only,
  ignore,
}: {
  value: string
  only: Array<string>
  ignore: Array<string>
}): boolean {
  if (only.length > 0) {
    return only.some((prefix) => value.startsWith(prefix))
  }

  return !ignore.some((prefix) => value.startsWith(prefix))
}

// The pattern is a regular expression with two conveniences on top: a dot is always literal, and an
// asterisk means “any run of characters”. Everything else keeps its regular expression meaning, so
// groups and alternation work, as in ‘(groups.)?drupal.org/user/*’. That also means an unbalanced
// bracket is a mistake in the pattern rather than a value that simply fails to match, so say so.
export function string_wildcard_match(text: string, pattern: string): boolean {
  let amended = pattern.replaceAll(DOT, `${BACKSLASH}${DOT}`)
  amended = amended.replaceAll(ASTERISK, `${DOT}${ASTERISK}`)

  if (!amended.startsWith(HAT)) {
    amended = HAT + amended
  }

  if (!amended.endsWith(DOLLAR)) {
    amended += DOLLAR
  }

  let regex: RegExp

  try {
    regex = new RegExp(amended)
  } catch (error) {
    return abort_with_error(`Invalid wildcard pattern ${qss(pattern)}: ${String(error)}`)
  }

  return regex.test(text)
}

export function string_remove_first(str: string, search: string): string {
  return str.replace(search, EMPTY)
}

export function string_remove_all(str: string, search: string): string {
  return str.split(search).join(EMPTY)
}

export function string_remove_start(str: string, search: string): string {
  return str.startsWith(search) ? str.slice(search.length) : str
}

// The end position is counted forwards rather than as a negative offset, because every string ends with
// the empty string and slice(0, -0) is slice(0, 0), which would throw the whole string away
export function string_remove_end(str: string, search: string): string {
  return str.endsWith(search) ? str.slice(0, str.length - search.length) : str
}

export function string_replaces(str: string, replacer: StringReplacer | null): string {
  return replacer ? replacer(str) : str
}

export function string_replace_first(str: string, search: string, replacement: string): string {
  return str.replace(search, replacement)
}

export function string_replace_all(str: string, search: string, replacement: string): string {
  return str.split(search).join(replacement)
}

export function string_replace_start(str: string, search: string, replacement: string): string {
  return str.startsWith(search) ? replacement + str.slice(search.length) : str
}

export function string_replace_end(str: string, search: string, replacement: string): string {
  return str.endsWith(search) ? str.slice(0, str.length - search.length) + replacement : str
}

export function string_map_to_object(map: StringMap): StringObject {
  const obj: StringObject = Object.fromEntries(map)

  return obj
}
