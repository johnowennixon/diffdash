import {readdirSync, readFileSync} from "node:fs"
import {join, relative} from "node:path"

import {CR, LF, TAB} from "./lib_char_control.js"
import {SPACE} from "./lib_char_punctuation.js"

// A non-printing character inlined in a source file can not be seen in an editor or a diff, so it
// is easily lost when the file is rewritten, or silently changes what a string means (a no-break
// space where a space was intended). Such characters belong in lib_char_control as named constants
// written with their escape form. This library finds any that slipped through, so a repository’s
// test suite can fail the build on them.
//
// What counts as invisible: every control character (Unicode category Cc, which is the C0 and C1
// ranges and DEL) other than tab, line feed and carriage return; every format character (Cf: the
// zero-width space and joiners, the bidirectional marks, embeddings, overrides and isolates, the
// soft hyphen, the word joiner, the byte-order mark and the tag characters); every space separator
// (Zs) other than the ordinary space, so the no-break space, the narrow no-break space, the
// ideographic space and the typographic spaces; the line and paragraph separators (Zl and Zp);
// and the Hangul fillers, which are letters by category but render as nothing. Combining marks
// (Mn) are deliberately not included: an accent or a variation selector modifies the character
// before it and is a legitimate part of text.
//
// The C0 check compares codepoints numerically rather than with a regular expression, because the
// linters forbid control characters in a pattern even in escaped form; the wider categories are
// matched by Unicode property, which the linters accept. The bounds are decimal because Biome and
// oxlint disagree about the case of hexadecimal digits.

const C0_LAST = 31 // U+001F, the last of the C0 control characters
const DEL = 127 // U+007F
const CODEPOINT_DIGITS = 4
const HEX = 16

const ALLOWED = new Set([TAB, LF, CR, SPACE].map((char) => char.codePointAt(0)))

// Letters by category that render as nothing: the Hangul choseong, jungseong and compatibility
// fillers, and the halfwidth Hangul filler
const HANGUL_FILLERS = new Set([4447, 4448, 12_644, 65_440]) // U+115F, U+1160, U+3164, U+FFA0

const INVISIBLE_CATEGORY = /^[\p{Cc}\p{Cf}\p{Zs}\p{Zl}\p{Zp}]$/u

export type CharControlScanHit = {
  column: number // one-based
  name: string // U+XXXX
}

// A C0 control character or DEL, other than tab, line feed and carriage return
export function char_control_scan_is_raw(codepoint: number): boolean {
  if (ALLOWED.has(codepoint)) {
    return false
  }

  return codepoint <= C0_LAST || codepoint === DEL
}

// Any character that renders as nothing, or as blank space other than the ordinary space
export function char_control_scan_is_invisible(codepoint: number): boolean {
  if (ALLOWED.has(codepoint)) {
    return false
  }

  if (char_control_scan_is_raw(codepoint) || HANGUL_FILLERS.has(codepoint)) {
    return true
  }

  return INVISIBLE_CATEGORY.test(String.fromCodePoint(codepoint))
}

// The first invisible character on a line, if any
export function char_control_scan_line(line: string): CharControlScanHit | undefined {
  let column = 0

  for (const char of line) {
    column += 1

    const codepoint = char.codePointAt(0) ?? 0

    if (char_control_scan_is_invisible(codepoint)) {
      const hex = codepoint.toString(HEX).toUpperCase().padStart(CODEPOINT_DIGITS, "0")

      return {column, name: `U+${hex}`}
    }
  }

  return undefined
}

// Every file with the extension under the named directories, as paths relative to the root
export function char_control_scan_files({
  root,
  dirs,
  extension,
}: {
  root: string
  dirs: Array<string>
  extension: string
}): Array<string> {
  const files: Array<string> = []

  for (const dir of dirs) {
    for (const entry of readdirSync(join(root, dir), {recursive: true, withFileTypes: true})) {
      if (entry.isFile() && entry.name.endsWith(extension)) {
        files.push(relative(root, join(entry.parentPath, entry.name)))
      }
    }
  }

  return files.toSorted()
}

// One finding per offending line, as ‘file:line:column contains U+XXXX’ with the file relative to
// the root, so the list reads as compiler-style locators
export function char_control_scan_findings({
  root,
  dirs,
  extension,
}: {
  root: string
  dirs: Array<string>
  extension: string
}): Array<string> {
  const findings: Array<string> = []

  for (const file of char_control_scan_files({root, dirs, extension})) {
    const lines = readFileSync(join(root, file), "utf8").split(LF)

    for (const [index, line] of lines.entries()) {
      const hit = char_control_scan_line(line)

      if (hit !== undefined) {
        findings.push(`${file}:${index + 1}:${hit.column} contains ${hit.name}`)
      }
    }
  }

  return findings
}
