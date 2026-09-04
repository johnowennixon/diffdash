import {describe, expect, test} from "#test-harness"

import {
  string_array_dedupe,
  string_array_difference,
  string_array_exclude_contains,
  string_array_exclude_endswith,
  string_array_exclude_equals,
  string_array_exclude_regex,
  string_array_exclude_startswith,
  string_array_filter,
  string_array_intersection,
  string_array_literal,
  string_array_push,
  string_array_push_when,
  string_array_replaces,
  string_array_tosorted_locale,
  string_array_width,
} from "../src/lib_string_array.js"

describe("string_array_literal", () => {
  test("splits lines, strips comments, trims, drops blanks", () => {
    const text = "  a  \n b # comment\nc // note\n\n  d"
    expect(string_array_literal(text)).toEqual(["a", "b", "c", "d"])
  })

  test("returns empty array for blank input", () => {
    expect(string_array_literal("   \n  \n")).toEqual([])
  })
})

describe("string_array_width", () => {
  test("returns the longest length", () => {
    expect(string_array_width(["a", "bbb", "cc"])).toBe(3)
  })

  test("returns zero for empty array", () => {
    expect(string_array_width([])).toBe(0)
  })
})

describe("string_array_push", () => {
  test("appends an item", () => {
    const array = ["a"]
    string_array_push(array, "b")
    expect(array).toEqual(["a", "b"])
  })
})

describe("string_array_push_when", () => {
  test("pushes when condition is true", () => {
    const array: Array<string> = []
    string_array_push_when(array, "x", true)
    expect(array).toEqual(["x"])
  })

  test("does not push when false or undefined", () => {
    const array: Array<string> = []
    string_array_push_when(array, "x", false)
    string_array_push_when(array, "y", undefined)
    expect(array).toEqual([])
  })
})

describe("string_array_dedupe", () => {
  test("removes duplicates preserving first order", () => {
    expect(string_array_dedupe(["a", "b", "a", "c", "b"])).toEqual(["a", "b", "c"])
  })
})

describe("string_array_tosorted_locale", () => {
  test("returns a sorted copy", () => {
    const input = ["banana", "apple", "cherry"]
    expect(string_array_tosorted_locale(input)).toEqual(["apple", "banana", "cherry"])
    expect(input).toEqual(["banana", "apple", "cherry"])
  })
})

describe("string_array_filter", () => {
  test("filters by predicate", () => {
    expect(string_array_filter(["a", "bb", "ccc"], (s) => s.length > 1)).toEqual(["bb", "ccc"])
  })
})

describe("string_array_replaces", () => {
  test("maps with a replacer", () => {
    expect(string_array_replaces(["a", "b"], (s) => s.toUpperCase())).toEqual(["A", "B"])
  })

  test("returns the original array when replacer is null", () => {
    const input = ["a", "b"]
    expect(string_array_replaces(input, null)).toBe(input)
  })
})

describe("string_array_exclude_equals", () => {
  test("removes exact matches", () => {
    expect(string_array_exclude_equals(["a", "b", "a"], "a")).toEqual(["b"])
  })
})

describe("string_array_exclude_startswith", () => {
  test("removes items with a prefix", () => {
    expect(string_array_exclude_startswith(["foo", "bar", "foobar"], "foo")).toEqual(["bar"])
  })
})

describe("string_array_exclude_endswith", () => {
  test("removes items with a suffix", () => {
    expect(string_array_exclude_endswith(["a.ts", "b.js", "c.ts"], ".ts")).toEqual(["b.js"])
  })
})

describe("string_array_exclude_contains", () => {
  test("removes items containing a substring", () => {
    expect(string_array_exclude_contains(["abc", "xyz", "axc"], "b")).toEqual(["xyz", "axc"])
  })
})

describe("string_array_exclude_regex", () => {
  test("removes items matching a regex", () => {
    expect(string_array_exclude_regex(["a1", "bb", "c2"], String.raw`\d`)).toEqual(["bb"])
  })
})

describe("string_array_difference", () => {
  test("returns items only in the first array", () => {
    expect(string_array_difference(["a", "b", "c"], ["b"])).toEqual(["a", "c"])
  })
})

describe("string_array_intersection", () => {
  test("returns items present in both arrays", () => {
    expect(string_array_intersection(["a", "b", "c"], ["b", "c", "d"])).toEqual(["b", "c"])
  })
})
