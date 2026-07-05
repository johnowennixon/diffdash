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

  test("rejects malformed bullet points", () => {
    const message = "This summary line is plenty long enough\n\nno bullet prefix here"
    expect(git_message_validate_get_result(message)).toEqual({valid: false, reason: "bullet points are malformed"})
  })

  test("accepts a well-formed message with dash bullets", () => {
    const message = "This summary line is plenty long enough\n\n- first point\n- second point"
    expect(git_message_validate_get_result(message)).toEqual({valid: true})
  })

  test("accepts asterisk bullets as well as dash bullets", () => {
    const message = "This summary line is plenty long enough\n\n* a starred point"
    expect(git_message_validate_get_result(message)).toEqual({valid: true})
  })
})
