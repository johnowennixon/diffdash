import {describe, expect, test} from "#test-harness"

import {
  text_clip_to_lines,
  text_get_head,
  text_get_tail,
  text_join_lines,
  text_lines_matching_only,
  text_lines_matching_remove,
  text_split_lines,
  text_split_words,
} from "../src/lib_text.js"

describe("text_split_lines", () => {
  test("splits on LF and CRLF", () => {
    expect(text_split_lines("a\nb\r\nc")).toEqual(["a", "b", "c"])
  })

  test("drops a single trailing empty line", () => {
    expect(text_split_lines("a\nb\n")).toEqual(["a", "b"])
  })

  test("keeps interior blank lines", () => {
    expect(text_split_lines("a\n\nb")).toEqual(["a", "", "b"])
  })
})

describe("text_join_lines", () => {
  test("joins with a trailing newline", () => {
    expect(text_join_lines(["a", "b"])).toBe("a\nb\n")
  })

  test("returns empty string for no lines", () => {
    expect(text_join_lines([])).toBe("")
  })

  test("round-trips with text_split_lines", () => {
    const text = "one\ntwo\nthree\n"
    expect(text_join_lines(text_split_lines(text))).toBe(text)
  })
})

describe("text_lines_matching_only", () => {
  test("keeps only matching lines", () => {
    expect(text_lines_matching_only("foo\nbar\nfoobar", "foo")).toBe("foo\nfoobar\n")
  })
})

describe("text_lines_matching_remove", () => {
  test("removes matching lines", () => {
    expect(text_lines_matching_remove("foo\nbar\nfoobar", "foo")).toBe("bar\n")
  })
})

describe("text_get_head", () => {
  test("returns the first n lines", () => {
    expect(text_get_head("a\nb\nc\nd", 2)).toBe("a\nb\n")
  })

  test("returns empty for a count of zero", () => {
    expect(text_get_head("a\nb\nc\nd", 0)).toBe("")
  })

  test("returns empty for a negative count", () => {
    expect(text_get_head("a\nb\nc\nd", -1)).toBe("")
  })
})

describe("text_get_tail", () => {
  test("returns the last n lines", () => {
    expect(text_get_tail("a\nb\nc\nd", 2)).toBe("c\nd\n")
  })

  test("returns empty for a count of zero", () => {
    expect(text_get_tail("a\nb\nc\nd", 0)).toBe("")
  })

  test("returns the whole text when the count exceeds the line count", () => {
    expect(text_get_tail("a\nb", 5)).toBe("a\nb\n")
  })
})

describe("text_clip_to_lines", () => {
  test("returns text unchanged when within budget", () => {
    expect(text_clip_to_lines("abc", 10)).toEqual({text: "abc", truncated: false})
  })

  test("clips at a line boundary when over budget", () => {
    expect(text_clip_to_lines("aaaa\nbbbb\ncccc", 6)).toEqual({text: "aaaa\n", truncated: true})
  })

  test("returns empty for a non-positive budget", () => {
    expect(text_clip_to_lines("abc", 0)).toEqual({text: "", truncated: true})
  })

  test("never returns more than the budget when a newline sits exactly at it", () => {
    expect(text_clip_to_lines("aaaa\nbbbb\ncccc", 4)).toEqual({text: "aaaa", truncated: true})
  })

  test("keeps a newline that sits just inside the budget", () => {
    expect(text_clip_to_lines("aaaa\nbbbb\ncccc", 5)).toEqual({text: "aaaa\n", truncated: true})
  })
})

describe("text_split_words", () => {
  test("splits on runs of whitespace", () => {
    expect(text_split_words("foo  bar\tbaz")).toEqual(["foo", "bar", "baz"])
  })

  test("drops leading and trailing whitespace", () => {
    expect(text_split_words("  foo bar  ")).toEqual(["foo", "bar"])
  })

  test("returns an empty array for the empty string", () => {
    expect(text_split_words("")).toEqual([])
  })
})
