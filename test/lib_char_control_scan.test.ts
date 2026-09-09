import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {COMBINING_ACUTE, ESC, RS, VS16} from "../src/lib_char_control.js"
import {
  char_control_scan_files,
  char_control_scan_findings,
  char_control_scan_is_invisible,
  char_control_scan_is_raw,
  char_control_scan_line,
} from "../src/lib_char_control_scan.js"

// The scan is exercised on a fixture tree first, so that the assertion over this repository below
// is known to be able to fail. The planted characters are written through named constants or
// escapes, never inlined, which is the rule the scan enforces.

const NO_BREAK_SPACE = "\u{00A0}"
const ZERO_WIDTH_SPACE = "\u{200B}"
const BYTE_ORDER_MARK = "\u{FEFF}"

let root: string

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "char-control-scan-"))
  mkdirSync(join(root, "src", "nested"), {recursive: true})
  mkdirSync(join(root, "test"))
  writeFileSync(
    join(root, "src", "clean.ts"),
    `const OK = "tab\\there caf${COMBINING_ACUTE} ❤${VS16}"\n\tconst INDENTED = 1\r\n`,
  )
  writeFileSync(join(root, "src", "nested", "planted.ts"), `const BAD = "${RS}"\nconst WORSE = "x${ESC}[0m"\n`)
  writeFileSync(join(root, "src", "notes.md"), `${RS}\n`)
  writeFileSync(join(root, "src", "spaced.ts"), `const A = 1${NO_BREAK_SPACE}\n${BYTE_ORDER_MARK}const B = 2\n`)
  writeFileSync(join(root, "test", "planted.test.ts"), `// ${ESC}\n// a${ZERO_WIDTH_SPACE}b\n`)
})

afterAll(() => {
  rmSync(root, {recursive: true, force: true})
})

describe("char_control_scan_is_raw", () => {
  test("allows tab, line feed and carriage return but no other C0 control or DEL", () => {
    expect(char_control_scan_is_raw(9)).toBe(false)
    expect(char_control_scan_is_raw(10)).toBe(false)
    expect(char_control_scan_is_raw(13)).toBe(false)
    expect(char_control_scan_is_raw(0)).toBe(true)
    expect(char_control_scan_is_raw(27)).toBe(true)
    expect(char_control_scan_is_raw(30)).toBe(true)
    expect(char_control_scan_is_raw(31)).toBe(true)
    expect(char_control_scan_is_raw(32)).toBe(false)
    expect(char_control_scan_is_raw(126)).toBe(false)
    expect(char_control_scan_is_raw(127)).toBe(true)
    expect(char_control_scan_is_raw(128)).toBe(false)
  })
})

describe("char_control_scan_is_invisible", () => {
  test("includes C1 controls, format characters, unusual spaces, separators and Hangul fillers", () => {
    expect(char_control_scan_is_invisible(30)).toBe(true) // record separator, as for is_raw
    expect(char_control_scan_is_invisible(133)).toBe(true) // U+0085 next line
    expect(char_control_scan_is_invisible(160)).toBe(true) // U+00A0 no-break space
    expect(char_control_scan_is_invisible(173)).toBe(true) // U+00AD soft hyphen
    expect(char_control_scan_is_invisible(8203)).toBe(true) // U+200B zero width space
    expect(char_control_scan_is_invisible(8205)).toBe(true) // U+200D zero width joiner
    expect(char_control_scan_is_invisible(8207)).toBe(true) // U+200F right-to-left mark
    expect(char_control_scan_is_invisible(8232)).toBe(true) // U+2028 line separator
    expect(char_control_scan_is_invisible(8239)).toBe(true) // U+202F narrow no-break space
    expect(char_control_scan_is_invisible(8288)).toBe(true) // U+2060 word joiner
    expect(char_control_scan_is_invisible(12_288)).toBe(true) // U+3000 ideographic space
    expect(char_control_scan_is_invisible(4448)).toBe(true) // U+1160 Hangul jungseong filler
    expect(char_control_scan_is_invisible(65_279)).toBe(true) // U+FEFF byte-order mark
    expect(char_control_scan_is_invisible(917_601)).toBe(true) // U+E0061 tag latin small letter a
  })

  test("leaves the ordinary space, tab, line feed, carriage return and visible text alone", () => {
    expect(char_control_scan_is_invisible(32)).toBe(false)
    expect(char_control_scan_is_invisible(9)).toBe(false)
    expect(char_control_scan_is_invisible(10)).toBe(false)
    expect(char_control_scan_is_invisible(13)).toBe(false)
    expect(char_control_scan_is_invisible(65)).toBe(false) // A
    expect(char_control_scan_is_invisible(8217)).toBe(false) // U+2019 right single quotation mark
    expect(char_control_scan_is_invisible(128_512)).toBe(false) // U+1F600 grinning face
  })

  test("leaves combining marks alone, accents and variation selectors included", () => {
    expect(char_control_scan_is_invisible(769)).toBe(false) // U+0301 combining acute accent
    expect(char_control_scan_is_invisible(847)).toBe(false) // U+034F combining grapheme joiner
    expect(char_control_scan_is_invisible(65_039)).toBe(false) // U+FE0F variation selector 16
  })
})

describe("char_control_scan_line", () => {
  test("names the first invisible character with a one-based column", () => {
    expect(char_control_scan_line(`ab${RS}c${ESC}`)).toEqual({column: 3, name: "U+001E"})
    expect(char_control_scan_line(`a${NO_BREAK_SPACE}b`)).toEqual({column: 2, name: "U+00A0"})
    expect(char_control_scan_line("plain\ttext")).toBeUndefined()
    expect(char_control_scan_line(`caf${COMBINING_ACUTE} ❤${VS16}`)).toBeUndefined()
  })

  test("counts columns in characters, not UTF-16 units", () => {
    expect(char_control_scan_line(`😀${RS}`)).toEqual({column: 2, name: "U+001E"})
  })
})

describe("char_control_scan_files", () => {
  test("lists files with the extension under the directories, recursively, relative to the root", () => {
    expect(char_control_scan_files({root, dirs: ["src", "test"], extension: ".ts"})).toEqual([
      "src/clean.ts",
      "src/nested/planted.ts",
      "src/spaced.ts",
      "test/planted.test.ts",
    ])
  })
})

describe("char_control_scan_findings", () => {
  test("reports each offending line as a locator and skips clean files", () => {
    expect(char_control_scan_findings({root, dirs: ["src", "test"], extension: ".ts"})).toEqual([
      "src/nested/planted.ts:1:14 contains U+001E",
      "src/nested/planted.ts:2:17 contains U+001B",
      "src/spaced.ts:1:12 contains U+00A0",
      "src/spaced.ts:2:1 contains U+FEFF",
      "test/planted.test.ts:1:4 contains U+001B",
      "test/planted.test.ts:2:5 contains U+200B",
    ])
  })

  test("finds nothing in this repository’s source and tests", () => {
    const repo = join(import.meta.dirname, "..")

    expect(char_control_scan_findings({root: repo, dirs: ["src", "test"], extension: ".ts"})).toEqual([])
  })
})
