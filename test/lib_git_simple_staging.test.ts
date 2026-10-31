import {execFileSync} from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {git_simple_open_git_repo} from "../src/lib_git_simple_open.js"
import {
  git_simple_staging_has_staged_changes,
  git_simple_staging_index_is_staged,
} from "../src/lib_git_simple_staging.js"

const GIT_AUTHOR = ["-c", "user.email=test@example.com", "-c", "user.name=Test"]

let root = ""

function run_git(args: Array<string>, cwd: string): void {
  execFileSync("git", [...GIT_AUTHOR, ...args], {cwd, stdio: "ignore"})
}

function make_repo(name: string): string {
  const repo = path.join(root, name)

  fs.mkdirSync(repo)
  run_git(["init", "--quiet"], repo)
  fs.writeFileSync(path.join(repo, "file.txt"), "content\n")
  fs.writeFileSync(path.join(repo, "other.txt"), "other\n")
  run_git(["add", "file.txt", "other.txt"], repo)
  run_git(["commit", "--quiet", "--message", "initial"], repo)

  return repo
}

describe("git_simple_staging_index_is_staged", () => {
  test("counts every change code as staged", () => {
    for (const index of ["A", "C", "D", "M", "R", "T"]) {
      expect(git_simple_staging_index_is_staged(index)).toBe(true)
    }
  })

  test("does not count an unchanged, untracked or ignored file as staged", () => {
    for (const index of [" ", "?", "!"]) {
      expect(git_simple_staging_index_is_staged(index)).toBe(false)
    }
  })
})

describe("git_simple_staging_has_staged_changes", () => {
  beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "git-simple-staging-"))
  })

  afterAll(() => {
    fs.rmSync(root, {recursive: true, force: true})
  })

  test("finds nothing staged in a clean repository", async () => {
    const git = await git_simple_open_git_repo(make_repo("clean"))

    expect(await git_simple_staging_has_staged_changes(git)).toBe(false)
  })

  test("does not count an untracked file as staged", async () => {
    const repo = make_repo("untracked")

    fs.writeFileSync(path.join(repo, "new.txt"), "new\n")

    expect(await git_simple_staging_has_staged_changes(await git_simple_open_git_repo(repo))).toBe(false)
  })

  test("finds a staged modification", async () => {
    const repo = make_repo("modified")

    fs.writeFileSync(path.join(repo, "file.txt"), "changed\n")
    run_git(["add", "file.txt"], repo)

    expect(await git_simple_staging_has_staged_changes(await git_simple_open_git_repo(repo))).toBe(true)
  })

  test("finds a staged change from a file to a symlink, which is a type change alone", async () => {
    const repo = make_repo("type_change")

    fs.rmSync(path.join(repo, "file.txt"))
    fs.symlinkSync("other.txt", path.join(repo, "file.txt"))
    run_git(["add", "file.txt"], repo)

    expect(execFileSync("git", ["status", "--porcelain"], {cwd: repo, encoding: "utf8"})).toBe("T  file.txt\n")

    expect(await git_simple_staging_has_staged_changes(await git_simple_open_git_repo(repo))).toBe(true)
  })
})
