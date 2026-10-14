import {describe, expect, test} from "#test-harness"

import {english_count, english_plural, english_plural_for_count} from "../src/lib_english.js"

describe("english_plural", () => {
  test("adds s to a normal noun", () => {
    expect(english_plural("dog")).toBe("dogs")
  })

  test("adds es to a noun ending in ss", () => {
    expect(english_plural("ass")).toBe("asses")
  })

  test("adds es to a noun ending in us", () => {
    expect(english_plural("bus")).toBe("buses")
  })

  test("adds es to a noun ending in x", () => {
    expect(english_plural("box")).toBe("boxes")
    expect(english_plural("suffix")).toBe("suffixes")
  })

  test("doubles a lone z before adding es", () => {
    expect(english_plural("quiz")).toBe("quizzes")
  })

  test("adds es to a noun that already ends in a double z", () => {
    expect(english_plural("buzz")).toBe("buzzes")
  })

  test("adds es to a noun ending in ch", () => {
    expect(english_plural("batch")).toBe("batches")
    expect(english_plural("branch")).toBe("branches")
  })

  test("adds es to a noun ending in sh", () => {
    expect(english_plural("dish")).toBe("dishes")
    expect(english_plural("hash")).toBe("hashes")
  })

  test("leaves a noun ending in a single s unchanged", () => {
    expect(english_plural("ads")).toBe("ads")
  })

  test("keeps the y after a vowel and adds s", () => {
    expect(english_plural("day")).toBe("days")
    expect(english_plural("key")).toBe("keys")
    expect(english_plural("boy")).toBe("boys")
    expect(english_plural("guy")).toBe("guys")
  })

  test("turns a y after a consonant into ies", () => {
    expect(english_plural("ply")).toBe("plies")
    expect(english_plural("fry")).toBe("fries")
    expect(english_plural("sty")).toBe("sties")
  })

  // No common English noun ends in ‘iy’, so this uses a made-up word to pin the vowel list down
  test("counts i as a vowel before the y", () => {
    expect(english_plural("abiy")).toBe("abiys")
  })

  test("adds s to a Kubernetes CRD name ending in nly", () => {
    expect(english_plural("only")).toBe("onlys")
    expect(english_plural("K8sHttpsOnly")).toBe("K8sHttpsOnlys")
  })

  test("returns plain s for the empty string", () => {
    expect(english_plural("")).toBe("s")
  })
})

describe("english_plural_for_count", () => {
  test("keeps the noun singular for exactly one", () => {
    expect(english_plural_for_count("row", 1)).toBe("row")
  })

  test("makes the noun plural for none and for more than one", () => {
    expect(english_plural_for_count("row", 0)).toBe("rows")
    expect(english_plural_for_count("row", 2)).toBe("rows")
  })

  test("follows the same plural rules as english_plural", () => {
    expect(english_plural_for_count("property", 3)).toBe("properties")
    expect(english_plural_for_count("box", 3)).toBe("boxes")
  })
})

describe("english_count", () => {
  test("puts the count before the singular noun for exactly one", () => {
    expect(english_count("database", 1)).toBe("1 database")
  })

  test("puts the count before the plural noun otherwise", () => {
    expect(english_count("database", 0)).toBe("0 databases")
    expect(english_count("library", 653)).toBe("653 libraries")
  })
})
