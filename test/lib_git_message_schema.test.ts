import {describe, expect, test} from "#test-harness"

import {git_message_schema_format} from "../src/lib_git_message_schema.js"

describe("git_message_schema_format", () => {
  test("places a blank line after the summary and dash-prefixes bullets", () => {
    const result = git_message_schema_format({
      summary_line: "Add a new feature",
      extra_lines: ["It does this", "It does that"],
    })

    expect(result).toBe("Add a new feature\n\n- It does this\n- It does that")
  })

  test("preserves bullets that already start with a dash", () => {
    const result = git_message_schema_format({
      summary_line: "Fix a bug",
      extra_lines: ["- Already prefixed"],
    })

    expect(result).toBe("Fix a bug\n\n- Already prefixed")
  })

  test("yields summary and blank line when there are no extra lines", () => {
    const result = git_message_schema_format({
      summary_line: "Tidy up",
      extra_lines: [],
    })

    expect(result).toBe("Tidy up\n")
  })
})
