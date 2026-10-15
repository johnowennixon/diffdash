import {describe, expect, test} from "#test-harness"

import {
  string_map_to_object,
  string_matches_prefix_filter,
  string_remove_all,
  string_remove_end,
  string_remove_first,
  string_remove_start,
  string_replace_all,
  string_replace_end,
  string_replace_first,
  string_replace_start,
  string_replaces,
  string_sorter_codepoint,
  string_sorter_locale,
  string_to_printable,
  string_to_snake_slug,
  string_to_substituted,
  string_wildcard_match,
} from "../src/lib_string_function.js"

describe("string_sorter_locale", () => {
  test("orders alphabetically", () => {
    expect(string_sorter_locale("apple", "banana")).toBeLessThan(0)
    expect(string_sorter_locale("banana", "apple")).toBeGreaterThan(0)
    expect(string_sorter_locale("same", "same")).toBe(0)
  })
})

describe("string_remove_first", () => {
  test("removes only the first occurrence", () => {
    expect(string_remove_first("a-b-c", "-")).toBe("ab-c")
  })
})

describe("string_remove_all", () => {
  test("removes every occurrence", () => {
    expect(string_remove_all("a-b-c", "-")).toBe("abc")
  })
})

describe("string_remove_start", () => {
  test("removes a leading prefix", () => {
    expect(string_remove_start("foobar", "foo")).toBe("bar")
  })

  test("leaves string unchanged when prefix absent", () => {
    expect(string_remove_start("foobar", "baz")).toBe("foobar")
  })
})

describe("string_remove_end", () => {
  test("removes a trailing suffix", () => {
    expect(string_remove_end("foobar", "bar")).toBe("foo")
  })

  test("leaves string unchanged when suffix absent", () => {
    expect(string_remove_end("foobar", "baz")).toBe("foobar")
  })

  test("leaves string unchanged for an empty suffix", () => {
    expect(string_remove_end("foobar", "")).toBe("foobar")
  })
})

describe("string_replaces", () => {
  test("applies a replacer", () => {
    expect(string_replaces("abc", (s) => s.toUpperCase())).toBe("ABC")
  })

  test("returns the original when replacer is null", () => {
    expect(string_replaces("abc", null)).toBe("abc")
  })
})

describe("string_replace_first", () => {
  test("replaces the first occurrence only", () => {
    expect(string_replace_first("a-b-c", "-", "+")).toBe("a+b-c")
  })
})

describe("string_replace_all", () => {
  test("replaces every occurrence", () => {
    expect(string_replace_all("a-b-c", "-", "+")).toBe("a+b+c")
  })
})

describe("string_replace_start", () => {
  test("replaces a leading prefix", () => {
    expect(string_replace_start("foobar", "foo", "baz")).toBe("bazbar")
  })

  test("leaves string unchanged when prefix absent", () => {
    expect(string_replace_start("foobar", "xyz", "baz")).toBe("foobar")
  })
})

describe("string_replace_end", () => {
  test("replaces a trailing suffix", () => {
    expect(string_replace_end("foobar", "bar", "baz")).toBe("foobaz")
  })

  test("leaves string unchanged when suffix absent", () => {
    expect(string_replace_end("foobar", "xyz", "baz")).toBe("foobar")
  })

  test("appends for an empty suffix rather than replacing everything", () => {
    expect(string_replace_end("foobar", "", "baz")).toBe("foobarbaz")
  })
})

describe("string_map_to_object", () => {
  test("converts a map to an object", () => {
    const map = new Map([
      ["a", "1"],
      ["b", "2"],
    ])
    expect(string_map_to_object(map)).toEqual({a: "1", b: "2"})
  })

  test("returns an empty object for an empty map", () => {
    expect(string_map_to_object(new Map())).toEqual({})
  })
})

describe("string_matches_prefix_filter", () => {
  test("passes everything when both filters are empty", () => {
    expect(string_matches_prefix_filter({value: "anything", only: [], ignore: []})).toBe(true)
  })

  test("only shows values matching an only prefix", () => {
    expect(string_matches_prefix_filter({value: "Phonenumber - length", only: ["Phonenumber -"], ignore: []})).toBe(
      true,
    )
    expect(string_matches_prefix_filter({value: "Email - Label", only: ["Phonenumber -"], ignore: []})).toBe(false)
  })

  test("hides values matching an ignore prefix", () => {
    expect(string_matches_prefix_filter({value: "Phonenumber - length", only: [], ignore: ["Phonenumber -"]})).toBe(
      false,
    )
    expect(string_matches_prefix_filter({value: "Email - Label", only: [], ignore: ["Phonenumber -"]})).toBe(true)
  })

  test("only wins over ignore when both supplied", () => {
    expect(string_matches_prefix_filter({value: "abc", only: ["abc"], ignore: ["abc"]})).toBe(true)
  })
})

describe("string_wildcard_match", () => {
  test("matches a simple wildcard pattern", () => {
    expect(string_wildcard_match("github.com/johnowennixon", "github.com/*")).toBe(true)
  })

  test("escapes dots so they are literal", () => {
    expect(string_wildcard_match("githubxcom/foo", "github.com/*")).toBe(false)
  })

  test("matches a leading wildcard", () => {
    expect(string_wildcard_match("example.atlassian.net", "*.atlassian.net")).toBe(true)
  })

  test("anchors the pattern at both ends", () => {
    expect(string_wildcard_match("prefix-github.com/x", "github.com/*")).toBe(false)
    expect(string_wildcard_match("github.com", "github.com/*")).toBe(false)
  })

  test("supports regex groups in patterns", () => {
    expect(string_wildcard_match("youtube.com/channel/abc", "youtube.com/(c|channel|user)/*")).toBe(true)
  })

  test("supports an optional group, as the Drupal pattern relies on", () => {
    expect(string_wildcard_match("drupal.org/user/1", "(groups.)?drupal.org/user/*")).toBe(true)
    expect(string_wildcard_match("groups.drupal.org/user/1", "(groups.)?drupal.org/user/*")).toBe(true)
    expect(string_wildcard_match("other.drupal.org/user/1", "(groups.)?drupal.org/user/*")).toBe(false)
  })
})

describe("string_sorter_codepoint", () => {
  test("sorts ASCII upper case before lower case", () => {
    expect(["b", "A", "a", "B"].toSorted(string_sorter_codepoint)).toEqual(["A", "B", "a", "b"])
  })

  test("reports equal strings as equal", () => {
    expect(string_sorter_codepoint("same", "same")).toBe(0)
  })
})

describe("string_to_printable", () => {
  test("removes control characters", () => {
    expect(string_to_printable("a\u{0007}b\u{001B}c")).toBe("abc")
  })

  test("keeps plain spaces", () => {
    expect(string_to_printable("a b")).toBe("a b")
  })

  test("removes a non-space separator", () => {
    expect(string_to_printable("a\u{00A0}b")).toBe("ab")
  })

  test("keeps accented letters", () => {
    expect(string_to_printable("Adrián")).toBe("Adrián")
  })
})

describe("string_to_substituted", () => {
  test("keeps printable ASCII unchanged", () => {
    expect(string_to_substituted("plain ASCII 123")).toBe("plain ASCII 123")
  })

  test("replaces an accented letter with a question mark", () => {
    expect(string_to_substituted("Adrián")).toBe("Adri?n")
  })

  test("replaces a control character with a question mark", () => {
    expect(string_to_substituted("a\tb")).toBe("a?b")
  })

  test("replaces an astral character with a single question mark", () => {
    expect(string_to_substituted("a\u{1F600}b")).toBe("a?b")
  })
})

describe("string_to_snake_slug", () => {
  test("lowercases and joins words with underscores", () => {
    expect(string_to_snake_slug("Example Cloud Run")).toBe("example_cloud_run")
  })

  test("collapses a run of punctuation and spaces into one underscore", () => {
    expect(string_to_snake_slug("CI/CD systems")).toBe("ci_cd_systems")
    expect(string_to_snake_slug("B&Q products")).toBe("b_q_products")
  })

  test("drops leading and trailing separators", () => {
    expect(string_to_snake_slug("Storage buckets (regions)")).toBe("storage_buckets_regions")
    expect(string_to_snake_slug("  What is constraining me? ")).toBe("what_is_constraining_me")
  })

  test("keeps the letter under an accent", () => {
    expect(string_to_snake_slug("Café Adrián")).toBe("cafe_adrian")
  })

  test("gives the same result for titles differing only in case and punctuation", () => {
    expect(string_to_snake_slug("Ci Cd Systems")).toBe(string_to_snake_slug("CI/CD systems"))
  })

  test("gives the empty string for a title of nothing but punctuation", () => {
    expect(string_to_snake_slug("?!")).toBe("")
  })
})
