import {execFileSync, spawnSync} from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

const GIT_AUTHOR = ["-c", "user.email=test@example.com", "-c", "user.name=Test"]

let root = ""
let script = ""

function run_git(args: Array<string>, cwd: string): void {
  execFileSync("git", args, {cwd, stdio: "ignore"})
}

// The open helpers abort the process, so each case has to run in a child process to observe the exit and the message.
function open_repo(cwd: string): {status: number; stderr: string; stdout: string} {
  const result = spawnSync(process.execPath, [script, cwd], {encoding: "utf8"})

  return {status: result.status ?? -1, stderr: result.stderr, stdout: result.stdout}
}

describe("git_simple_open_git_repo", () => {
  beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "git-simple-open-"))

    // The built artefact rather than the source, so it works whichever runtime the harness spawns: bun runs
    // TypeScript directly, but the node the Vitest harness spawns cannot resolve it.
    const module_path = path.join(import.meta.dirname, "..", "dist", "src", "lib_git_simple_open.js")

    script = path.join(root, "open.mjs")

    fs.writeFileSync(
      script,
      [
        `import {git_simple_open_git_repo} from ${JSON.stringify(module_path)}`,
        "await git_simple_open_git_repo(process.argv[2])",
        'process.stdout.write("opened")',
        "",
      ].join("\n"),
    )

    fs.mkdirSync(path.join(root, "nonrepo"))

    run_git(["init", "--quiet", "--bare", path.join(root, "bare.git")], root)

    const tree = path.join(root, "tree")

    fs.mkdirSync(tree)
    run_git(["init", "--quiet"], tree)
    fs.writeFileSync(path.join(tree, "file.txt"), "content\n")
    fs.mkdirSync(path.join(tree, "subdir"))
    run_git(["add", "file.txt"], tree)
    run_git([...GIT_AUTHOR, "commit", "--quiet", "--message", "initial"], tree)
    run_git(["worktree", "add", "--quiet", path.join(root, "worktree"), "-b", "linked"], tree)
  })

  afterAll(() => {
    fs.rmSync(root, {recursive: true, force: true})
  })

  test("opens a repository from its working tree root", () => {
    expect(open_repo(path.join(root, "tree")).stdout).toBe("opened")
  })

  test("opens a repository from a subdirectory of its working tree", () => {
    expect(open_repo(path.join(root, "tree", "subdir")).stdout).toBe("opened")
  })

  test("opens a repository from a linked worktree, where .git is a gitdir file", () => {
    expect(fs.statSync(path.join(root, "worktree", ".git")).isFile()).toBe(true)

    expect(open_repo(path.join(root, "worktree")).stdout).toBe("opened")
  })

  test("rejects a bare repository by name rather than as a non-repository", () => {
    const result = open_repo(path.join(root, "bare.git"))

    expect(result.status).toBe(1)
    expect(result.stderr).toContain("Cannot operate on a bare repository")
  })

  test("rejects a directory that is not in a repository", () => {
    const result = open_repo(path.join(root, "nonrepo"))

    expect(result.status).toBe(1)
    expect(result.stderr).toContain("is not in a git repository")
  })
})
