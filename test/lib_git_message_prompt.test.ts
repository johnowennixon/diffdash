import {describe, expect, spyOn, test} from "#test-harness"

import {
  git_message_prompt_get_system,
  git_message_prompt_get_user,
  git_message_prompt_get_user_result,
  git_message_prompt_truncation_warnings,
} from "../src/lib_git_message_prompt.js"
import {SECRET_CHECK_REDACTED} from "../src/lib_secret_check.js"
import * as tell from "../src/lib_tell.js"

const base_inputs = {
  diffstat: "file.ts | 2 +-",
  diff: "@@ -1 +1 @@\n-old\n+new",
  extra_prompts: undefined,
  language_name: "English",
  has_redactions: false,
}

const big_inputs = {
  ...base_inputs,
  diffstat: "x".repeat(500),
  diff: "y".repeat(500),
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

  test("allows one to five additional sentences in both formats", () => {
    for (const has_structured_json of [false, true]) {
      const system = git_message_prompt_get_system({has_structured_json, inputs: base_inputs})
      expect(system).toContain("between one and five additional sentences")
      expect(system).toContain("never write more than five additional sentences")
      expect(system).not.toContain("at least two additional sentences")
    }
  })

  test("demands at least one additional sentence, so no model returns the summary alone", () => {
    const system = git_message_prompt_get_system({has_structured_json: true, inputs: base_inputs})
    expect(system).toContain("Always write at least one additional sentence, even for the smallest change")
  })

  test("shows a full stop in the summary example without asking for one", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("as a command such as ‘Add a flag.’.")
    expect(system).not.toContain("ending with a full stop")
  })

  test("puts the word limit in the format block, which the user prompt repeats", () => {
    const user = git_message_prompt_get_user({has_structured_json: true, inputs: base_inputs, max_length: 10_000})
    expect(user).toContain("each of no more than twenty words")
  })

  test("asks for statements rather than commands in the additional sentences", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("as a statement about the code, never as a command")
  })

  test("bans any mention of a lockfile that follows a dependency change", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("do not mention the lockfile at all")
    expect(system).not.toContain("needs no sentence of its own")
  })

  test("warns against reasoning from code the diff does not show", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).toContain("usually defined in one of those gaps")
    expect(system).toContain("Never claim that something is missing, undefined, unused or will fail")
  })

  test("does not describe the input as staged, since history rewriting sends commits", () => {
    const system = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    expect(system).not.toContain("--staged")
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

  test("announces truncation in the prompt when the budget is tiny, but tells nothing", () => {
    const warn = spyOn(tell, "tell_warning").mockImplementation(tell.tell_nowhere)
    const user = git_message_prompt_get_user({has_structured_json: false, inputs: big_inputs, max_length: 20})
    expect(user).toContain("has been truncated")
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })

  test("explains the redaction marker after the diff when values were redacted", () => {
    const redacted_inputs = {...base_inputs, diff: `+key=${SECRET_CHECK_REDACTED}`, has_redactions: true}
    const user = git_message_prompt_get_user({has_structured_json: false, inputs: redacted_inputs, max_length: 10_000})
    const note = `Please note: each ‘${SECRET_CHECK_REDACTED}’ in the Diff above replaces a secret-like value`
    expect(user).toContain(note)
    expect(user.indexOf(note)).toBeGreaterThan(user.indexOf("</diff>"))
    expect(user).toContain("never present it as the value")
  })

  test("says nothing about redaction when no values were redacted", () => {
    const user = git_message_prompt_get_user({has_structured_json: false, inputs: base_inputs, max_length: 10_000})
    expect(user).not.toContain(SECRET_CHECK_REDACTED)
  })

  test("leaves the system prompt the same whether or not values were redacted", () => {
    const system_plain = git_message_prompt_get_system({has_structured_json: false, inputs: base_inputs})
    const system_redacted = git_message_prompt_get_system({
      has_structured_json: false,
      inputs: {...base_inputs, has_redactions: true},
    })
    expect(system_redacted).toBe(system_plain)
  })
})

describe("git_message_prompt_get_user_result", () => {
  test("returns the same prompt as git_message_prompt_get_user", () => {
    const {user_prompt} = git_message_prompt_get_user_result({
      has_structured_json: false,
      inputs: big_inputs,
      max_length: 20,
    })
    const user = git_message_prompt_get_user({has_structured_json: false, inputs: big_inputs, max_length: 20})
    expect(user_prompt).toBe(user)
  })

  test("reports no truncation when content fits", () => {
    const {truncations} = git_message_prompt_get_user_result({
      has_structured_json: false,
      inputs: base_inputs,
      max_length: 10_000,
    })
    expect(truncations).toEqual({diffstat_truncated: false, diff_truncated: false})
  })

  test("reports a truncated diffstat apart from the diff", () => {
    const {truncations} = git_message_prompt_get_user_result({
      has_structured_json: false,
      inputs: {...base_inputs, diffstat: "x".repeat(500)},
      max_length: 600,
    })
    expect(truncations).toEqual({diffstat_truncated: true, diff_truncated: false})
  })

  test("reports a truncated diff apart from the diffstat", () => {
    const {truncations} = git_message_prompt_get_user_result({
      has_structured_json: false,
      inputs: {...base_inputs, diff: "y".repeat(500)},
      max_length: 100,
    })
    expect(truncations).toEqual({diffstat_truncated: false, diff_truncated: true})
  })
})

describe("git_message_prompt_truncation_warnings", () => {
  test("returns nothing when nothing was truncated", () => {
    expect(git_message_prompt_truncation_warnings({diffstat_truncated: false, diff_truncated: false})).toEqual([])
  })

  test("returns one warning for each truncated part, the diffstat first", () => {
    const warnings = git_message_prompt_truncation_warnings({diffstat_truncated: true, diff_truncated: true})
    expect(warnings).toEqual([
      "The Diffstat is too long to fit in the user prompt - it is being truncated",
      "The Diff is too long to fit in the user prompt - it is being truncated",
    ])
  })

  test("names only the part that was truncated", () => {
    const warnings = git_message_prompt_truncation_warnings({diffstat_truncated: false, diff_truncated: true})
    expect(warnings).toEqual(["The Diff is too long to fit in the user prompt - it is being truncated"])
  })
})
