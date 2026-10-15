import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {
  credentials_comment_editable,
  credentials_file_write,
  credentials_get,
  credentials_profile_names,
} from "../src/lib_credentials.js"

function mode_of(file_path: string): number {
  return fs.statSync(file_path).mode % 0o1000
}

describe("credentials_file_write", () => {
  let base = ""

  beforeAll(() => {
    base = fs.mkdtempSync(path.join(os.tmpdir(), "credentials-write-"))
  })

  afterAll(() => {
    fs.rmSync(base, {recursive: true, force: true})
  })

  test("creates a new file readable by its owner alone", () => {
    const file_path = path.join(base, "NEW_NAME.text")

    credentials_file_write({file_path, text: "value\n"})

    expect(fs.readFileSync(file_path, {encoding: "utf8"})).toBe("value\n")
    expect(mode_of(file_path)).toBe(0o600)
  })

  test("tightens an existing file that a checkout left open to group and others", () => {
    const file_path = path.join(base, "OLD_NAME.comment")
    fs.writeFileSync(file_path, "old\n")
    fs.chmodSync(file_path, 0o664)

    credentials_file_write({file_path, text: "new\n"})

    expect(fs.readFileSync(file_path, {encoding: "utf8"})).toBe("new\n")
    expect(mode_of(file_path)).toBe(0o600)
  })
})

describe("credentials_get", () => {
  // A name no store will ever hold, so these tests read the environment path alone and
  // fall through to a store miss rather than to a real credential.
  const name = "LIB_CREDENTIALS_TEST_ONLY_NAME"

  test("returns the environment value when the variable is set", () => {
    process.env[name] = "from-the-environment"

    try {
      expect(credentials_get(name)).toBe("from-the-environment")
    } finally {
      delete process.env[name]
    }
  })

  test("returns an empty environment value rather than falling through to the store", () => {
    process.env[name] = ""

    try {
      expect(credentials_get(name)).toBe("")
    } finally {
      delete process.env[name]
    }
  })

  test("returns null when the name is neither set nor in the store", () => {
    delete process.env[name]

    expect(credentials_get(name)).toBeNull()
  })
})

describe("credentials_profile_names", () => {
  test("reads the bare names inside the _names list the profile loops over", () => {
    const text = [
      'if [ "$USER" = someone ]; then',
      "  _names=(",
      "    # gog unlocks its file keyring with this",
      "    GOG_KEYRING_PASSWORD",
      "",
      "    # npm reads these",
      "    NPM_TOKEN",
      "    NPM_TOKEN_PERSONAL_WRITE",
      "  )",
      "  declare -A _credentials",
      // Escaped so these stay shell text: the braces are the profile script's, not ours.
      // eslint-disable-next-line @stylistic/quotes
      `  for _name in "\${_names[@]}"; do`,
      // eslint-disable-next-line @stylistic/quotes
      `    export "$_name=\${_credentials[$_name]}"`,
      "  done",
      "fi",
    ].join("\n")

    expect(credentials_profile_names(text)).toEqual(["GOG_KEYRING_PASSWORD", "NPM_TOKEN", "NPM_TOKEN_PERSONAL_WRITE"])
  })

  test("reads the array-reference form the profile script uses", () => {
    // Escaped so these stay shell text: the braces are the profile script's, not ours.
    // eslint-disable-next-line @stylistic/quotes
    const text = [`  export ONE="\${_credentials[ONE]}"`, `  export TWO="\${_credentials[TWO]}"`].join("\n")

    expect(credentials_profile_names(text)).toEqual(["ONE", "TWO"])
  })

  test("reads a literal assignment too, so an unconverted line is still seen", () => {
    expect(credentials_profile_names("export KEY='value'")).toEqual(["KEY"])
  })

  test("ignores the guard, the loader and other shell lines", () => {
    const text = [
      "#!/bin/sh",
      'if [ "$USER" = someone ]; then',
      "  declare -A _credentials",
      '  eval "$(credentials_loader --bash-array _credentials)"',
      // eslint-disable-next-line @stylistic/quotes
      `  [ "\${#_credentials[@]}" -gt 0 ] || printf oops`,
      "  unset _credentials",
      "fi",
    ].join("\n")

    expect(credentials_profile_names(text)).toEqual([])
  })

  test("returns each name once and in order", () => {
    const text = ["export B=1", "export A=2", "export B=3"].join("\n")

    expect(credentials_profile_names(text)).toEqual(["A", "B"])
  })

  test("returns nothing for empty text", () => {
    expect(credentials_profile_names("")).toEqual([])
  })
})

describe("credentials_comment_editable", () => {
  test("accepts a single-line comment", () => {
    expect(credentials_comment_editable("expires 2029-12-31")).toBe(true)
  })

  test("accepts no comment at all, because there is nothing to lose", () => {
    expect(credentials_comment_editable(null)).toBe(true)
  })

  test("accepts an empty comment", () => {
    expect(credentials_comment_editable("")).toBe(true)
  })

  test("refuses a comment spanning two lines", () => {
    expect(credentials_comment_editable("first line\nsecond line")).toBe(false)
  })

  test("refuses a comment with a trailing newline, which the reader would have trimmed", () => {
    expect(credentials_comment_editable("one line\n")).toBe(false)
  })
})
