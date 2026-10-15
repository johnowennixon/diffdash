import {describe, expect, spyOn, test} from "#test-harness"

import {git_message_prompt_get_system, git_message_prompt_get_user} from "../src/lib_git_message_prompt.js"
import * as tell from "../src/lib_tell.js"

const base_inputs = {
  diffstat: "file.ts | 2 +-",
  diff: "@@ -1 +1 @@\n-old\n+new",
  extra_prompts: undefined,
  language_name: "English",
}

describe("git_message_prompt_get_system", () => {
  test("mentions the requested language", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("conversational English")
  })

  test("uses the structured format wording when structured json is available", () => {
    const system = git_message_prompt_get_system({has_structured_json: true, inputs: base_inputs})
    expect(system).toContain("summary_line:")
    expect(system).not.toContain("Second line: completely blank")
  })

  test("uses the unstructured format wording otherwise", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("Second line: completely blank")
    expect(system).not.toContain("summary_line:")
  })

  test("includes any extra prompts", () => {
    const system = git_message_prompt_get_system({
      has_structured_json: false,
      inputs: {...base_inputs, extra_prompts: ["Keep it terse"]},
    })
    expect(system).toContain("Keep it terse")
  })

  test("keeps the imperative mood to the summary line", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("Write the summary line in the imperative mood")
    expect(system).not.toContain("Use the imperative mood")
  })

  test("asks for a reason only when the diff shows one, with no first person", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("only when the diff makes one evident")
    expect(system).toContain("Never write in the first person.")
    expect(system).not.toContain("Be humble")
  })

  test("gives no example hedge word, so the models do not all copy it", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("and then hedge it once.")
    expect(system).not.toContain("probably")
  })

  test("sets a floor of two additional sentences", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("at least two additional sentences")
  })

  test("is trimmed of leading and trailing whitespace", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toBe(system.trim())
  })
})

describe("git_message_prompt_get_user", () => {
  test("wraps the diffstat and diff in their tags", () => {
    const user = git_message_prompt_get_user({has_structured_json: false, inputs: base_inputs, max_length: 10_000})
    expect(user).toContain("<diffstat>\nfile.ts | 2 +-</diffstat>")
    expect(user).toContain("<diff>\n@@ -1 +1 @@\n-old\n+new</diff>")
  })

  test("does not announce truncation when content fits", () => {
    const user = git_message_prompt_get_user({has_structured_json: false, inputs: base_inputs, max_length: 10_000})
    expect(user).not.toContain("has been truncated")
  })

  test("announces truncation when the budget is tiny", () => {
    const big_inputs = {
      ...base_inputs,
      diffstat: "x".repeat(500),
      diff: "y".repeat(500),
    }
    const warn = spyOn(tell, "tell_warning").mockImplementation(tell.tell_nowhere)
    const user = git_message_prompt_get_user({has_structured_json: false, inputs: big_inputs, max_length: 20})
    expect(user).toContain("has been truncated")
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
})
