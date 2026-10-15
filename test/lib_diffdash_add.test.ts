import {describe, expect, test} from "#test-harness"

import {diffdash_add_footer, diffdash_add_issue, diffdash_add_prefix_or_suffix} from "../src/lib_diffdash_add.js"
import {git_message_footer_parse} from "../src/lib_git_message_footer.js"
import type {LlmConfig} from "../src/lib_llm_config.js"

describe("diffdash_add_footer", () => {
  test("names DiffDash in the footer, whatever package it was built in", () => {
    const llm_config = {llm_model_name: "test-model"} as unknown as LlmConfig

    const footer_result = git_message_footer_parse(diffdash_add_footer({git_message: "subject\n", llm_config}))

    expect(footer_result.tool_name).toBe("diffdash")
    expect(footer_result.model).toBe("test-model")
  })
})

describe("diffdash_add_issue", () => {
  test("returns the message unchanged when no issue is given", () => {
    expect(diffdash_add_issue({git_message: "subject\nbody", add_issue: undefined})).toBe("subject\nbody")
  })

  test("adds the issue key in square brackets to the first line only", () => {
    expect(diffdash_add_issue({git_message: "subject\nbody", add_issue: "JN-86"})).toBe("[JN-86] subject\nbody")
  })

  test("puts the issue key ahead of a prefix", () => {
    const git_message = diffdash_add_prefix_or_suffix({
      git_message: "subject\nbody",
      add_prefix: "PRE",
      add_suffix: undefined,
    })

    expect(diffdash_add_issue({git_message, add_issue: "JN-86"})).toBe("[JN-86] PRE subject\nbody")
  })
})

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
