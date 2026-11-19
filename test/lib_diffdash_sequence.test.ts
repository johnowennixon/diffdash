import {execFileSync, spawnSync} from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {fixture_child_env_inherited} from "./fixture_child_env.js"

const GIT_AUTHOR = ["-c", "user.email=test@example.com", "-c", "user.name=Test"]

// Every provider gets a key it will refuse, so a run that wrongly reaches a model costs nothing, and the scratch home
// keeps the user’s own config files and credential store out of the run
const DUMMY_KEYS = ["ANTHROPIC_API_KEY", "DEEPSEEK_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY", "OPENROUTER_API_KEY"]

let root = ""
let program = ""

function run_git(args: Array<string>, cwd: string): void {
  execFileSync("git", [...GIT_AUTHOR, ...args], {cwd, stdio: "ignore"})
}

function git_output(args: Array<string>, cwd: string): string {
  return execFileSync("git", args, {cwd, encoding: "utf8"})
}

function make_repo(name: string): string {
  const repo = path.join(root, name)

  fs.mkdirSync(repo)
  run_git(["init", "--quiet", "--initial-branch", "main"], repo)
  fs.writeFileSync(path.join(repo, "file.txt"), "first\n")
  run_git(["add", "file.txt"], repo)
  run_git(["commit", "--quiet", "--message", "initial"], repo)

  return repo
}

// The sequence aborts the process, so the built program runs as a child to observe the exit and the messages. Its
// stdin is a pipe, so it is never interactive.
function run_diffdash(cwd: string, args: Array<string>): {status: number; stderr: string; stdout: string} {
  const env: Record<string, string | undefined> = {...fixture_child_env_inherited(), HOME: path.join(root, "home")}

  delete env["DIFFDASH_LLM_MODEL"]

  for (const key of DUMMY_KEYS) {
    env[key] = "invalid"
  }

  // The scratch home has no Git identity, and without one a commit that should not happen would fail anyway
  env["GIT_AUTHOR_NAME"] = "Test"
  env["GIT_AUTHOR_EMAIL"] = "test@example.com"
  env["GIT_COMMITTER_NAME"] = "Test"
  env["GIT_COMMITTER_EMAIL"] = "test@example.com"

  const result = spawnSync(process.execPath, [program, ...args], {cwd, env, encoding: "utf8"})

  return {status: result.status ?? -1, stderr: result.stderr, stdout: result.stdout}
}

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "diffdash-sequence-"))
  fs.mkdirSync(path.join(root, "home"))

  // The built artefact rather than the source, so it works whichever runtime the harness spawns
  program = path.join(import.meta.dirname, "..", "dist", "src", "diffdash.js")
})

afterAll(() => {
  fs.rmSync(root, {recursive: true, force: true})
})

describe("diffdash_sequence_normal", () => {
  test("refuses to run during an unresolved merge rather than committing the conflict markers", () => {
    const repo = make_repo("conflict")

    run_git(["checkout", "--quiet", "-b", "side"], repo)
    fs.writeFileSync(path.join(repo, "file.txt"), "side\n")
    run_git(["commit", "--quiet", "--all", "--message", "side"], repo)
    run_git(["checkout", "--quiet", "main"], repo)
    fs.writeFileSync(path.join(repo, "file.txt"), "main\n")
    run_git(["commit", "--quiet", "--all", "--message", "main"], repo)
    spawnSync("git", [...GIT_AUTHOR, "merge", "side"], {cwd: repo, stdio: "ignore"})

    const head_before = git_output(["rev-parse", "HEAD"], repo)

    const result = run_diffdash(repo, [
      "--non-interactive",
      "--auto-add",
      "--auto-commit",
      "--disable-push",
      "--fallback",
      "Merge the side branch.",
    ])

    expect(result.status).toBe(1)
    expect(result.stderr).toContain("Cannot operate on a repository with conflicts")
    expect(git_output(["rev-parse", "HEAD"], repo)).toBe(head_before)
  })

  test("refuses before generating a message when the commit could not be confirmed", () => {
    const repo = make_repo("unconfirmable")

    fs.writeFileSync(path.join(repo, "file.txt"), "second\n")
    run_git(["add", "file.txt"], repo)

    const result = run_diffdash(repo, ["--non-interactive", "--fallback", "Change the file."])

    expect(result.status).toBe(1)
    expect(result.stderr).toContain("Cannot confirm the commit because stdin is not interactive")
    expect(result.stdout + result.stderr).not.toContain("Generating")
  })
})

describe("diffdash_sequence_output", () => {
  test("refuses to describe an empty diff when nothing is staged", () => {
    const repo = make_repo("nothing_staged")

    fs.writeFileSync(path.join(repo, "file.txt"), "unstaged\n")

    const result = run_diffdash(repo, ["--just-output"])

    expect(result.status).toBe(1)
    expect(result.stderr).toContain("No staged changes found")
    expect(result.stdout + result.stderr).not.toContain("Failed to generate")
  })
})
