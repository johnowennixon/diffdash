import {execFileSync, spawnSync} from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {EMPTY} from "../src/lib_char_empty.js"

// A pipe buffer holds 64 KB, so anything larger exercises the partial writes that a single writeSync reports.
const PIPE_BUFFER_BYTES = 65_536

// What a program killed by SIGPIPE reports, which the writer emulates because Node suppresses the signal
const SIGPIPE_EXIT_STATUS = 141

const LONG_LENGTH = PIPE_BUFFER_BYTES * 4

let root = ""

// The script imports the built artefact rather than the source, so it works whichever runtime the harness
// spawns: bun runs TypeScript directly, but the node the Vitest harness spawns cannot resolve it.
function write_script(body: string): string {
  const script = path.join(root, `script-${body.length}-${Math.abs(body.length * 31)}.mjs`)
  const module_path = path.join(import.meta.dirname, "..", "dist", "src", "lib_stdio_write.js")

  fs.writeFileSync(script, `import {stdio_write_stdout} from ${JSON.stringify(module_path)}\n${body}\n`)

  return script
}

// Running through a child process is the only way to give the writer a real pipe rather than the test runner’s stdout.
function run_through_pipe(script: string): Buffer {
  return execFileSync(process.execPath, [script], {maxBuffer: LONG_LENGTH * 8})
}

// A reader that stops early has to be a real one, so the shell builds the pipeline and reports the
// writer’s own status from PIPESTATUS rather than the reader’s.
function run_through_closing_reader(script: string): {status: number; stderr: string} {
  const command = `${process.execPath} ${JSON.stringify(script)} | head -c 10 > /dev/null; exit "\${PIPESTATUS[0]}"`

  const result = spawnSync("bash", ["-c", command], {encoding: "utf8"})

  return {status: result.status ?? -1, stderr: result.stderr}
}

describe("stdio_write_stdout", () => {
  beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "stdio-write-"))
  })

  afterAll(() => {
    fs.rmSync(root, {recursive: true, force: true})
  })

  test("writes a short message to a pipe in full", () => {
    const script = write_script('stdio_write_stdout("hello")')

    expect(run_through_pipe(script).toString()).toBe("hello")
  })

  test("writes a message larger than the pipe buffer in full", () => {
    const script = write_script(`stdio_write_stdout("x".repeat(${LONG_LENGTH}))`)

    expect(run_through_pipe(script).length).toBe(LONG_LENGTH)
  })

  test("does not split a multi-byte character across a partial write", () => {
    const count = LONG_LENGTH
    const script = write_script(`stdio_write_stdout("…".repeat(${count}))`)

    const output = run_through_pipe(script).toString("utf8")

    expect(output.length).toBe(count)
    expect(output).toBe("…".repeat(count))
  })

  test("writes nothing for an empty message", () => {
    const script = write_script('stdio_write_stdout("")')

    expect(run_through_pipe(script).length).toBe(0)
  })

  test("dies as SIGPIPE would when the reader closes early, without a stack trace", () => {
    const script = write_script(`stdio_write_stdout("x".repeat(${LONG_LENGTH}))`)

    const {status, stderr} = run_through_closing_reader(script)

    expect(status).toBe(SIGPIPE_EXIT_STATUS)
    expect(stderr).toBe(EMPTY)
  })
})
