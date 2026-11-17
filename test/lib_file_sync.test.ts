import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {file_sync_copy, file_sync_realpath, file_sync_remove_dir_empty, file_sync_rename} from "../src/lib_file_sync.js"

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

describe("file_sync_remove_dir_empty", () => {
  test("removes an empty directory", () => {
    const dir_path = path.join(root, "remove-empty")

    fs.mkdirSync(dir_path)

    file_sync_remove_dir_empty(dir_path)

    expect(fs.existsSync(dir_path)).toBe(false)
  })

  test("refuses a directory that is not empty", () => {
    const dir_path = path.join(root, "remove-full")
    const inner_path = path.join(dir_path, "inner.txt")

    fs.mkdirSync(dir_path)
    fs.writeFileSync(inner_path, "inner")

    expect(() => file_sync_remove_dir_empty(dir_path)).toThrow()
    expect(fs.readFileSync(inner_path, "utf8")).toBe("inner")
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

  test("rewrites a relative symlink inside the copy as an absolute one by default", () => {
    const source = path.join(root, "copy-default-source")
    const copied = path.join(root, "copy-default-result")

    fs.mkdirSync(source)
    fs.writeFileSync(path.join(source, "inner.txt"), "inner")
    fs.symlinkSync("inner.txt", path.join(source, "sibling"))

    file_sync_copy({source_path: source, target_path: copied, recursive: true})

    expect(fs.readlinkSync(path.join(copied, "sibling"))).toBe(path.join(source, "inner.txt"))
  })

  test("keeps a relative symlink inside the copy as written with verbatim_symlinks", () => {
    const source = path.join(root, "copy-verbatim-source")
    const copied = path.join(root, "copy-verbatim-result")

    fs.mkdirSync(source)
    fs.writeFileSync(path.join(source, "inner.txt"), "inner")
    fs.symlinkSync("inner.txt", path.join(source, "sibling"))

    file_sync_copy({source_path: source, target_path: copied, recursive: true, verbatim_symlinks: true})

    expect(fs.readlinkSync(path.join(copied, "sibling"))).toBe("inner.txt")
  })
})

describe("file_sync_realpath", () => {
  test("follows a chain of symlinks to the real path", () => {
    const target = path.join(root, "realpath-target")
    const first = path.join(root, "realpath-first")
    const second = path.join(root, "realpath-second")

    fs.mkdirSync(target)
    fs.symlinkSync("realpath-target", first)
    fs.symlinkSync("realpath-first", second)

    expect(file_sync_realpath(second)).toBe(fs.realpathSync(target))
  })
})
