import {describe, expect, test} from "#test-harness"

import {git_message_validate_get_result} from "../src/lib_git_message_validate.js"

describe("git_message_validate_get_result", () => {
  test("rejects an empty message", () => {
    expect(git_message_validate_get_result("")).toEqual({valid: false, reason: "message is empty"})
  })

  test("rejects a whitespace-only message", () => {
    expect(git_message_validate_get_result("   \n  ")).toEqual({valid: false, reason: "message is empty"})
  })

  test("rejects a message shorter than the minimum length", () => {
    expect(git_message_validate_get_result("Too short")).toEqual({
      valid: false,
      reason: "too short (minimum 40 characters)",
    })
  })

  test("rejects a message longer than the maximum length", () => {
    const long_message = "A".repeat(4001)
    expect(git_message_validate_get_result(long_message)).toEqual({
      valid: false,
      reason: "too long (maximum 4000 characters)",
    })
  })

  test("rejects a message with fewer than three lines", () => {
    const message = "This summary line is plenty long enough to pass\n"
    expect(git_message_validate_get_result(message)).toEqual({valid: false, reason: "need at least 3 lines"})
  })

  test("rejects a missing blank line after the summary", () => {
    const message = "This summary line is plenty long enough\nnot blank\n- a bullet"
    expect(git_message_validate_get_result(message)).toEqual({
      valid: false,
      reason: "missing blank line after summary line",
    })
  })

  test("rejects a line that is not a bullet, naming the line", () => {
    const message = "This summary line is plenty long enough\n\nno bullet prefix here."
    expect(git_message_validate_get_result(message)).toEqual({valid: false, reason: "line 3 is not a bullet"})
  })

  test("rejects an unbulleted closing paragraph after the bullets", () => {
    const message =
      "This summary line is plenty long enough\n\n- First point.\n- Second point.\nI am not certain this was wanted."
    expect(git_message_validate_get_result(message)).toEqual({valid: false, reason: "line 5 is not a bullet"})
  })

  test("rejects a blank line between the bullets", () => {
    const message = "This summary line is plenty long enough\n\n- First point.\n\n- Second point."
    expect(git_message_validate_get_result(message)).toEqual({valid: false, reason: "line 4 is not a bullet"})
  })

  test("rejects an empty bullet, with or without a trailing space", () => {
    const with_space = "This summary line is plenty long enough\n\n- First point.\n- \n- Second point."
    expect(git_message_validate_get_result(with_space)).toEqual({valid: false, reason: "line 4 is an empty bullet"})

    const without_space = "This summary line is plenty long enough\n\n- First point.\n*\n- Second point."
    expect(git_message_validate_get_result(without_space)).toEqual({valid: false, reason: "line 4 is an empty bullet"})
  })

  test("rejects a bullet that stops in mid-sentence", () => {
    const message = "This summary line is plenty long enough\n\n- First point.\n- so that the\n- validator passes."
    expect(git_message_validate_get_result(message)).toEqual({valid: false, reason: "line 4 does not end a sentence"})
  })

  test("accepts a well-formed message with dash bullets", () => {
    const message = "This summary line is plenty long enough\n\n- First point.\n- Second point!"
    expect(git_message_validate_get_result(message)).toEqual({valid: true})
  })

  test("accepts asterisk bullets as well as dash bullets", () => {
    const message = "This summary line is plenty long enough\n\n* A starred point?"
    expect(git_message_validate_get_result(message)).toEqual({valid: true})
  })

  test("accepts a bullet that opens with an identifier and closes a quotation", () => {
    const message = "This summary line is plenty long enough\n\n- `lib_dir_user` now reads “HOME.”"
    expect(git_message_validate_get_result(message)).toEqual({valid: true})
  })
})
