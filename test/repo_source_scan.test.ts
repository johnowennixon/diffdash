import {join} from "node:path"

import {describe, expect, test} from "#test-harness"

import {source_scan_findings} from "../src/lib_source_scan.js"

// This file is deliberately not named after a module. An unused-library pruner treats a test named after
// no module as a root of its keep-graph, so this check keeps lib_source_scan alive even where no program uses it.
// That ‘lib_source_scan.test.ts’ shows the scan can fail is what makes this pass mean something.

describe("repo_source_scan", () => {
  test("finds nothing in this repository’s source and tests", () => {
    const repo = join(import.meta.dirname, "..")

    expect(source_scan_findings({root: repo, dirs: ["src", "test"], extension: ".ts"})).toEqual([])
  })
})
