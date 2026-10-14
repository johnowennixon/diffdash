import {describe, expect, test} from "#test-harness"

import {git_message_sentence_is_ended, git_message_sentence_split} from "../src/lib_git_message_sentence.js"

describe("git_message_sentence_split", () => {
  test("leaves a single sentence whole", () => {
    expect(git_message_sentence_split("It does this.")).toEqual(["It does this."])
  })

  test("splits after a closing quote or bracket", () => {
    expect(git_message_sentence_split("It says “done.” Then it stops (quietly.) After that, nothing.")).toEqual([
      "It says “done.”",
      "Then it stops (quietly.)",
      "After that, nothing.",
    ])
  })

  test("splits at a capital letter but not at a dotted name before a lower-case word", () => {
    expect(git_message_sentence_split("It drops the .git suffix. The tooling that depended on .git remains.")).toEqual([
      "It drops the .git suffix.",
      "The tooling that depended on .git remains.",
    ])
  })

  test("does not split inside a backtick code span", () => {
    expect(git_message_sentence_split("It reads `foo. Bar` from the file. It then stops.")).toEqual([
      "It reads `foo. Bar` from the file.",
      "It then stops.",
    ])
  })

  test("does not split after an unclosed backtick", () => {
    expect(git_message_sentence_split("It reads `foo. Bar from the file.")).toEqual([
      "It reads `foo. Bar from the file.",
    ])
  })

  test("does not split a version number or a sentence end with no capital after it", () => {
    expect(git_message_sentence_split("It needs Node 24.1 Or later. then more.")).toEqual([
      "It needs Node 24.1 Or later. then more.",
    ])
  })
})

describe("git_message_sentence_is_ended", () => {
  test("accepts a full stop, an exclamation mark or a question mark", () => {
    expect(git_message_sentence_is_ended("It does this.")).toBe(true)
    expect(git_message_sentence_is_ended("It does this!")).toBe(true)
    expect(git_message_sentence_is_ended("Does it do this?")).toBe(true)
  })

  test("accepts closing quotes and brackets after the final mark", () => {
    expect(git_message_sentence_is_ended("It says “done.”")).toBe(true)
    expect(git_message_sentence_is_ended("It stops (quietly.)")).toBe(true)
    expect(git_message_sentence_is_ended("It says ‘done.’)")).toBe(true)
  })

  test("rejects a fragment that stops in mid-sentence", () => {
    expect(git_message_sentence_is_ended("so that the validator")).toBe(false)
    expect(git_message_sentence_is_ended("It ends with a closer but no mark”")).toBe(false)
    expect(git_message_sentence_is_ended("It ends with a colon:")).toBe(false)
  })

  test("rejects an empty text or one holding only closers", () => {
    expect(git_message_sentence_is_ended("")).toBe(false)
    expect(git_message_sentence_is_ended("”)")).toBe(false)
  })
})
