import {describe, expect, test} from "#test-harness"

import {
  git_message_repair,
  git_message_repair_describe,
  git_message_repair_none,
} from "../src/lib_git_message_repair.js"
import {git_message_validate_get_result} from "../src/lib_git_message_validate.js"

describe("git_message_repair_describe", () => {
  test("describes nothing when no repair was made", () => {
    expect(git_message_repair_describe(git_message_repair_none())).toEqual([])
  })

  test("gives one phrase per kind of repair, singular or plural by count", () => {
    expect(
      git_message_repair_describe({
        trailing_whitespace: 1,
        blank_lines: 2,
        empty_bullets: 1,
        asterisk_bullets: 3,
        split_bullets: 2,
        bullet_full_stops: 4,
        summary_full_stops: 1,
        summary_blank_lines: 1,
      }),
    ).toEqual([
      "added a full stop to the summary line",
      "added the blank line after the summary line",
      "added a full stop to 4 bullets",
      "split 2 bullets",
      "dropped 1 empty bullet",
      "dropped 2 blank lines",
      "changed 3 asterisk bullets to dashes",
      "trimmed trailing whitespace from 1 line",
    ])
  })
})

describe("git_message_repair", () => {
  test("adds the blank line when the first bullet follows the summary directly", () => {
    // The shape a model returned in October 2026, which also lacked the summary’s full stop
    const result = git_message_repair(
      "Exit with the SIGPIPE status when a reader closes\n- The writer now exits with status `141`.\n- A test checks it.",
    )

    expect(result.git_message).toBe(
      "Exit with the SIGPIPE status when a reader closes.\n\n- The writer now exits with status `141`.\n- A test checks it.",
    )
    expect(result.repairs).toEqual({...git_message_repair_none(), summary_full_stops: 1, summary_blank_lines: 1})
    expect(git_message_validate_get_result(result.git_message).valid).toBe(true)
  })

  test("adds the blank line before an asterisk bullet and changes it to a dash", () => {
    const result = git_message_repair("Add a feature to the tool.\n* It does this.")

    expect(result.git_message).toBe("Add a feature to the tool.\n\n- It does this.")
    expect(result.repairs).toEqual({...git_message_repair_none(), asterisk_bullets: 1, summary_blank_lines: 1})
  })

  test("leaves a second line of prose for the validator to reject", () => {
    const message = "Add a feature to the tool.\nIt does this.\n- It does that."

    const result = git_message_repair(message)

    expect(result).toEqual({git_message: message, repairs: git_message_repair_none()})
    expect(git_message_validate_get_result(result.git_message).valid).toBe(false)
  })

  test("leaves a well-formed message unchanged and reports no repairs", () => {
    const message = "Add a feature to the tool.\n\n- It does this.\n- It does that."

    expect(git_message_repair(message)).toEqual({git_message: message, repairs: git_message_repair_none()})
  })

  test("does not count the surrounding whitespace a plain-text model ends with", () => {
    const result = git_message_repair("Add a feature to the tool.\n\n- It does this.\n")

    expect(result).toEqual({
      git_message: "Add a feature to the tool.\n\n- It does this.",
      repairs: git_message_repair_none(),
    })
  })

  test("removes trailing whitespace from the summary and the bullets", () => {
    const result = git_message_repair("Add a feature to the tool.  \n\n- It does this. \n- It does that.")

    expect(result.git_message).toBe("Add a feature to the tool.\n\n- It does this.\n- It does that.")
    expect(result.repairs.trailing_whitespace).toBe(2)
  })

  test("drops blank lines between the bullets", () => {
    const result = git_message_repair(
      "Add a feature to the tool.\n\n- It does this.\n\n- It does that.\n  \n- And more.",
    )

    expect(result.git_message).toBe("Add a feature to the tool.\n\n- It does this.\n- It does that.\n- And more.")
    expect(result.repairs).toEqual({...git_message_repair_none(), blank_lines: 2})
  })

  test("drops empty bullets, including one left by an empty structured item", () => {
    const result = git_message_repair("Add a feature to the tool.\n\n- It does this.\n- \n-\n* \n- It does that.")

    expect(result.git_message).toBe("Add a feature to the tool.\n\n- It does this.\n- It does that.")
    expect(result.repairs).toEqual({...git_message_repair_none(), empty_bullets: 3})
  })

  test("changes asterisk bullets to dash bullets", () => {
    const result = git_message_repair("Add a feature to the tool.\n\n* It does this.\n- It does that.")

    expect(result.git_message).toBe("Add a feature to the tool.\n\n- It does this.\n- It does that.")
    expect(result.repairs).toEqual({...git_message_repair_none(), asterisk_bullets: 1})
  })

  test("leaves the blank line after the summary in place", () => {
    const result = git_message_repair("Add a feature to the tool.\n   \n- It does this.")

    expect(result.git_message).toBe("Add a feature to the tool.\n\n- It does this.")
    expect(result.repairs).toEqual(git_message_repair_none())
  })

  test("leaves an unbulleted line for the validator to reject", () => {
    const message = "Add a feature to the tool.\n\n- It does this.\nI am not certain this was wanted."

    expect(git_message_repair(message)).toEqual({git_message: message, repairs: git_message_repair_none()})
  })

  test("splits a bullet holding several sentences into one bullet per sentence", () => {
    const result = git_message_repair(
      "Add a feature to the tool.\n\n- It does this. It also does that! Is it wanted? Perhaps.\n- One more.",
    )

    expect(result.git_message).toBe(
      "Add a feature to the tool.\n\n- It does this.\n- It also does that!\n- Is it wanted?\n- Perhaps.\n- One more.",
    )
    expect(result.repairs).toEqual({...git_message_repair_none(), split_bullets: 1})
  })

  test("splits a bullet converted from an asterisk", () => {
    const result = git_message_repair("Add a feature to the tool.\n\n* It does this. It does that.")

    expect(result.git_message).toBe("Add a feature to the tool.\n\n- It does this.\n- It does that.")
    expect(result.repairs).toEqual({...git_message_repair_none(), asterisk_bullets: 1, split_bullets: 1})
  })

  test("does not split the summary line", () => {
    const message = "Add a feature. Then use it.\n\n- It does this."

    expect(git_message_repair(message)).toEqual({git_message: message, repairs: git_message_repair_none()})
  })

  test("adds a full stop to a summary line that lacks one", () => {
    const result = git_message_repair("Bump the pinned Node.js version to `24`\n\n- It does this.")

    expect(result.git_message).toBe("Bump the pinned Node.js version to `24`.\n\n- It does this.")
    expect(result.repairs).toEqual({...git_message_repair_none(), summary_full_stops: 1})
  })

  test("adds the full stop after trimming trailing whitespace from the summary", () => {
    const result = git_message_repair("Add a feature to the tool  \n\n- It does this.")

    expect(result.git_message).toBe("Add a feature to the tool.\n\n- It does this.")
    expect(result.repairs).toEqual({...git_message_repair_none(), trailing_whitespace: 1, summary_full_stops: 1})
  })

  test("adds a full stop to every bullet when none of them ends a sentence", () => {
    // The shape a model returned in May 2025, with the summary’s full stop missing too
    const result = git_message_repair(
      'Add an ackrc file\n\n- Configure ack to skip directories named "out"\n- Ignore files with the `lock` extension',
    )

    expect(result.git_message).toBe(
      'Add an ackrc file.\n\n- Configure ack to skip directories named "out".\n- Ignore files with the `lock` extension.',
    )
    expect(result.repairs).toEqual({...git_message_repair_none(), summary_full_stops: 1, bullet_full_stops: 2})
    expect(git_message_validate_get_result(result.git_message).valid).toBe(true)
  })

  test("adds a full stop to a single bullet that is a whole sentence", () => {
    const result = git_message_repair("Add a feature to the tool.\n\n- It does this")

    expect(result.git_message).toBe("Add a feature to the tool.\n\n- It does this.")
    expect(result.repairs).toEqual({...git_message_repair_none(), bullet_full_stops: 1})
  })

  test("leaves one unfinished bullet among finished ones for the validator", () => {
    const message = "Add a feature to the tool.\n\n- It does this.\n- It does that"

    expect(git_message_repair(message)).toEqual({git_message: message, repairs: git_message_repair_none()})
  })

  test("leaves bullets that read as one sentence broken across them", () => {
    for (const message of [
      "Add a feature to the tool.\n\n- It updates the config so that\n- The build uses Node 24",
      "Add a feature to the tool.\n\n- It updates the config\n- and the build uses Node 24",
      "Add a feature to the tool.\n\n- It updates the following settings:\n- The build uses Node 24",
      "Add a feature to the tool.\n\n- It updates the config,\n- The build uses Node 24",
    ]) {
      const result = git_message_repair(message)

      expect(result).toEqual({git_message: message, repairs: git_message_repair_none()})
      expect(git_message_validate_get_result(result.git_message).valid).toBe(false)
    }
  })

  test("leaves a summary ending in a question mark or a closing quote alone", () => {
    for (const summary of ["Is the cache still needed?", "Rename the helper to “quote_smart.”"]) {
      const message = `${summary}\n\n- It does this.`

      expect(git_message_repair(message)).toEqual({git_message: message, repairs: git_message_repair_none()})
    }
  })
})
