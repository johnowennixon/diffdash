import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {file_is_readable} from "../src/lib_file_is.js"

let root = ""

describe("file_is_readable", () => {
  beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "lib-file-is-"))

    fs.writeFileSync(path.join(root, "open.txt"), "text\n")
    fs.writeFileSync(path.join(root, "closed.txt"), "text\n")
    fs.chmodSync(path.join(root, "closed.txt"), 0o200)
  })

  afterAll(() => {
    fs.rmSync(root, {recursive: true, force: true})
  })

  test("is true for a file that can be read", () => {
    expect(file_is_readable(path.join(root, "open.txt"))).toBe(true)
  })

  // Root reads any file whatever its mode, so the check only means something for an ordinary user
  test.skipIf(process.getuid?.() === 0)("is false for a file without read permission", () => {
    expect(file_is_readable(path.join(root, "closed.txt"))).toBe(false)
  })

  test("is false for a path that does not exist", () => {
    expect(file_is_readable(path.join(root, "missing.txt"))).toBe(false)
  })
})
