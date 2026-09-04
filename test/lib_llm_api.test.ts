import {afterEach, describe, expect, test} from "#test-harness"

import {llm_api_get_api_key, llm_api_get_api_key_env} from "../src/lib_llm_api.js"

const saved_value = process.env["OPENAI_API_KEY"]

afterEach(() => {
  if (saved_value === undefined) {
    delete process.env["OPENAI_API_KEY"]
  } else {
    process.env["OPENAI_API_KEY"] = saved_value
  }
})

describe("llm_api_get_api_key_env", () => {
  test("maps each API code to its environment variable name", () => {
    expect(llm_api_get_api_key_env("anthropic")).toBe("ANTHROPIC_API_KEY")
    expect(llm_api_get_api_key_env("deepseek")).toBe("DEEPSEEK_API_KEY")
    expect(llm_api_get_api_key_env("google")).toBe("GEMINI_API_KEY")
    expect(llm_api_get_api_key_env("openai")).toBe("OPENAI_API_KEY")
    expect(llm_api_get_api_key_env("openrouter")).toBe("OPENROUTER_API_KEY")
  })
})

describe("llm_api_get_api_key", () => {
  test("returns the value when the key is set", () => {
    process.env["OPENAI_API_KEY"] = "sk-test-value"

    expect(llm_api_get_api_key("openai")).toBe("sk-test-value")
  })

  // An unset variable now falls through to the credential store, so whether it comes back
  // null depends on the machine; that path is covered against a store-less name in
  // lib_credentials.test.ts rather than here.

  test("returns null when the key is set but empty", () => {
    process.env["OPENAI_API_KEY"] = ""

    expect(llm_api_get_api_key("openai")).toBeNull()
  })
})
