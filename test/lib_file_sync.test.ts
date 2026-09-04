import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {file_sync_copy, file_sync_rename} from "../src/lib_file_sync.js"

let root = ""

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "file-sync-"))
})

afterAll(() => {
  fs.rmSync(root, {force: true, recursive: true})
})

describe("file_sync_rename", () => {
  test("renames a file", () => {
    const old_path = path.join(root, "rename-old.txt")
    const new_path = path.join(root, "rename-new.txt")

    fs.writeFileSync(old_path, "content")

    file_sync_rename({old_path, new_path})

    expect(fs.existsSync(old_path)).toBe(false)
    expect(fs.readFileSync(new_path, "utf8")).toBe("content")
  })

  test("renames a directory", () => {
    const old_path = path.join(root, "rename-old-dir")
    const new_path = path.join(root, "rename-new-dir")

    fs.mkdirSync(old_path)
    fs.writeFileSync(path.join(old_path, "inner.txt"), "inner")

    file_sync_rename({old_path, new_path})

    expect(fs.existsSync(old_path)).toBe(false)
    expect(fs.readFileSync(path.join(new_path, "inner.txt"), "utf8")).toBe("inner")
  })
})

describe("file_sync_copy", () => {
  // The recursive option must stay on when dereferencing a symlink to a file,
  // because Node’s cpSync wrongly throws ERR_FS_EISDIR without it.
  test("dereferences a symlink to a file when recursive is on", () => {
    const target = path.join(root, "copy-target.txt")
    const link = path.join(root, "copy-link")
    const copied = path.join(root, "copy-result.txt")

    fs.writeFileSync(target, "linked")
    fs.symlinkSync("copy-target.txt", link)

    file_sync_copy({source_path: link, target_path: copied, dereference: true, recursive: true})

    expect(fs.lstatSync(copied).isSymbolicLink()).toBe(false)
    expect(fs.readFileSync(copied, "utf8")).toBe("linked")
  })

  test("dereferences a symlink to a directory", () => {
    const target = path.join(root, "copy-target-dir")
    const link = path.join(root, "copy-link-dir")
    const copied = path.join(root, "copy-result-dir")

    fs.mkdirSync(target)
    fs.writeFileSync(path.join(target, "inner.txt"), "inner")
    fs.symlinkSync("copy-target-dir", link)

    file_sync_copy({source_path: link, target_path: copied, dereference: true, recursive: true})

    expect(fs.lstatSync(copied).isDirectory()).toBe(true)
    expect(fs.readFileSync(path.join(copied, "inner.txt"), "utf8")).toBe("inner")
  })
})
