import {describe, expect, test} from "#test-harness"

import {diffdash_add_prefix_or_suffix} from "../src/lib_diffdash_add.js"

describe("diffdash_add_prefix_or_suffix", () => {
  test("returns the message unchanged when neither prefix nor suffix is given", () => {
    expect(
      diffdash_add_prefix_or_suffix({git_message: "subject\nbody", add_prefix: undefined, add_suffix: undefined}),
    ).toBe("subject\nbody")
  })

  test("adds a prefix to the first line only", () => {
    expect(
      diffdash_add_prefix_or_suffix({git_message: "subject\nbody", add_prefix: "PRE", add_suffix: undefined}),
    ).toBe("PRE subject\nbody")
  })

  test("puts a prefix that is an issue key in square brackets", () => {
    expect(
      diffdash_add_prefix_or_suffix({git_message: "subject\nbody", add_prefix: "JN-86", add_suffix: undefined}),
    ).toBe("[JN-86] subject\nbody")
  })

  test("keeps a prefix that is not an issue key as given", () => {
    for (const add_prefix of ["WIP:", "[JN-86]", "jn-86"]) {
      expect(diffdash_add_prefix_or_suffix({git_message: "subject\nbody", add_prefix, add_suffix: undefined})).toBe(
        `${add_prefix} subject\nbody`,
      )
    }
  })

  test("adds a suffix to the first line only", () => {
    expect(
      diffdash_add_prefix_or_suffix({git_message: "subject\nbody", add_prefix: undefined, add_suffix: "SUF"}),
    ).toBe("subject SUF\nbody")
  })

  test("adds both a prefix and a suffix to the first line", () => {
    expect(diffdash_add_prefix_or_suffix({git_message: "subject\nbody", add_prefix: "PRE", add_suffix: "SUF"})).toBe(
      "PRE subject SUF\nbody",
    )
  })
})
