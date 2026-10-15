import {describe, expect, test} from "#test-harness"

import {git_message_issue_bracket, git_message_issue_is_key} from "../src/lib_git_message_issue.js"

describe("git_message_issue_is_key", () => {
  test("accepts issue keys", () => {
    for (const text of ["JN-70", "AB#123", "XEN-1069", "STOR-350"]) {
      expect(git_message_issue_is_key(text)).toBe(true)
    }
  })

  test("rejects anything else", () => {
    for (const text of [
      "",
      "JN",
      "J-70",
      "ABCDE-70",
      "jn-70",
      "JN_70",
      "JN-7a",
      "[JN-70]",
      " JN-70",
      "JN-70 ",
      "WIP:",
    ]) {
      expect(git_message_issue_is_key(text)).toBe(false)
    }
  })
})

describe("git_message_issue_bracket", () => {
  test("puts the key in square brackets", () => {
    expect(git_message_issue_bracket("JN-70")).toBe("[JN-70]")
  })
})
