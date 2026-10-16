import {afterAll, beforeAll, describe, expect, spyOn, test} from "#test-harness"

import * as abort from "../src/lib_abort.js"
import {language_default_get, language_get_code_choices, language_get_name_from_code} from "../src/lib_language.js"

class LanguageTestAbort extends Error {}

describe("language_get_code_choices", () => {
  test("returns one code per language detail", () => {
    const choices = language_get_code_choices()
    expect(choices).toContain("en")
    expect(choices).toContain("en-GB")
    expect(choices).toContain("en-US")
    expect(choices).toContain("fr")
    expect(choices).toContain("zh-TW")
    expect(choices).toHaveLength(52)
  })

  test("returns only string codes", () => {
    for (const code of language_get_code_choices()) {
      expect(typeof code).toBe("string")
    }
  })

  test("keeps the codes in codepoint order", () => {
    const choices = language_get_code_choices()
    const sorted = choices.toSorted((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    expect(choices).toEqual(sorted)
  })
})

describe("language_get_name_from_code", () => {
  test("maps known codes to their names", () => {
    expect(language_get_name_from_code("en")).toBe("English")
    expect(language_get_name_from_code("en-GB")).toBe("British English")
    expect(language_get_name_from_code("en-US")).toBe("American English")
    expect(language_get_name_from_code("en-AU")).toBe("Australian English")
    expect(language_get_name_from_code("en-IN")).toBe("Indian English")
    expect(language_get_name_from_code("en-NZ")).toBe("New Zealand English")
    expect(language_get_name_from_code("de")).toBe("German")
    expect(language_get_name_from_code("zh-CN")).toBe("Chinese (Simplified)")
  })
})

describe("language_default_get", () => {
  let error: ReturnType<typeof spyOn>

  beforeAll(() => {
    error = spyOn(abort, "abort_with_error").mockImplementation(() => {
      throw new LanguageTestAbort()
    })
  })

  afterAll(() => {
    error.mockRestore()
  })

  test("falls back to plain English with no source when no config file names a language", () => {
    expect(language_default_get(undefined)).toEqual({value: "en", source: undefined})
  })

  test("takes a config file’s code and names the file as its source", () => {
    expect(language_default_get({value: "en-GB", file_path: "/home/user/.tool.json5"})).toEqual({
      value: "en-GB",
      source: "/home/user/.tool.json5",
    })
  })

  test("stops on an unknown code and names the file it came from", () => {
    expect(() => language_default_get({value: "en-XX", file_path: "/home/user/.tool.json5"})).toThrow(LanguageTestAbort)
    expect(error).toHaveBeenCalledWith("Unknown language code ‘en-XX’ in ‘/home/user/.tool.json5’")
  })
})
