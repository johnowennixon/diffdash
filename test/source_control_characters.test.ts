import {readdirSync, readFileSync} from "node:fs"
import {join, relative} from "node:path"

import {describe, expect, test} from "#test-harness"

import {CR, LF, TAB} from "../src/lib_char_control.js"

// A non-printing character inlined in a source file can not be seen in an editor or a diff, so
// it is easily lost when the file is rewritten. Such characters belong in lib_char_control as
// named constants written with their escape form. This test fails the build if any source or
// test file contains one: the C0 controls other than tab, line feed and carriage return, and DEL.
//
// The check compares codepoints numerically rather than with a regular expression, because the
// linters forbid control characters in a pattern even in escaped form, so this file passes its
// own check and needs no lint suppression. The bounds are decimal because Biome and oxlint
// disagree about the case of hexadecimal digits.
const C0_LAST = 31 // U+001F, the last of the C0 control characters
const DEL = 127 // U+007F
const ALLOWED = new Set([TAB, LF, CR].map((char) => char.codePointAt(0)))

const ROOT = join(import.meta.dirname, "..")

// Only Node’s own file APIs, so the test runs unchanged in every subset
const SCANNED_DIRS = ["src", "test"]

function is_raw_control(codepoint: number): boolean {
  if (ALLOWED.has(codepoint)) {
    return false
  }

  return codepoint <= C0_LAST || codepoint === DEL
}

// The first raw control character on a line, as a one-based column and a U+XXXX name
function line_control_character(line: string): {column: number; name: string} | undefined {
  let column = 0

  for (const char of line) {
    column += 1

    const codepoint = char.codePointAt(0) ?? 0

    if (is_raw_control(codepoint)) {
      return {column, name: `U+${codepoint.toString(16).toUpperCase().padStart(4, "0")}`}
    }
  }

  return undefined
}

function typescript_files(): Array<string> {
  const files: Array<string> = []

  for (const dir of SCANNED_DIRS) {
    for (const entry of readdirSync(join(ROOT, dir), {recursive: true, withFileTypes: true})) {
      if (entry.isFile() && entry.name.endsWith(".ts")) {
        files.push(relative(ROOT, join(entry.parentPath, entry.name)))
      }
    }
  }

  return files.toSorted()
}

function control_character_findings(): Array<string> {
  const findings: Array<string> = []

  for (const file of typescript_files()) {
    const lines = readFileSync(join(ROOT, file), "utf8").split("\n")

    for (const [index, line] of lines.entries()) {
      const found = line_control_character(line)

      if (found !== undefined) {
        findings.push(`${file}:${index + 1}:${found.column} contains ${found.name}`)
      }
    }
  }

  return findings
}

describe("source files", () => {
  test("contain no raw control characters", () => {
    expect(control_character_findings()).toEqual([])
  })
})
