import {describe, expect, test} from "#test-harness"

import {language_get_code_choices, language_get_name_from_code} from "../src/lib_language.js"

describe("language_get_code_choices", () => {
  test("returns one code per language detail", () => {
    const choices = language_get_code_choices()
    expect(choices).toContain("en")
    expect(choices).toContain("fr")
    expect(choices).toContain("zh-TW")
    expect(choices).toHaveLength(44)
  })

  test("returns only string codes", () => {
    for (const code of language_get_code_choices()) {
      expect(typeof code).toBe("string")
    }
  })
})

describe("language_get_name_from_code", () => {
  test("maps known codes to their names", () => {
    expect(language_get_name_from_code("en")).toBe("English")
    expect(language_get_name_from_code("de")).toBe("German")
    expect(language_get_name_from_code("zh-CN")).toBe("Chinese (Simplified)")
  })
})
