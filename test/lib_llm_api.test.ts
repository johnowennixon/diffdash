import {afterEach, describe, expect, test} from "#test-harness"

import type {LlmApiCode} from "../src/lib_llm_api.js"
import {llm_api_get_api_key, llm_api_get_api_key_env, llm_api_get_concurrency} from "../src/lib_llm_api.js"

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

describe("llm_api_get_concurrency", () => {
  test("gives every API code a whole number of at least one", () => {
    const llm_api_codes: Array<LlmApiCode> = ["anthropic", "deepseek", "google", "openai", "openrouter"]

    for (const llm_api_code of llm_api_codes) {
      const concurrency = llm_api_get_concurrency(llm_api_code)

      expect(Number.isInteger(concurrency)).toBe(true)
      expect(concurrency).toBeGreaterThanOrEqual(1)
    }
  })

  test("allows DeepSeek the most, as it allows thousands of requests in flight", () => {
    expect(llm_api_get_concurrency("deepseek")).toBe(16)
    expect(llm_api_get_concurrency("anthropic")).toBeLessThan(llm_api_get_concurrency("deepseek"))
  })

  test("allows OpenAI the fewest, as it counts each request’s maximum output tokens against its token limit", () => {
    expect(llm_api_get_concurrency("openai")).toBe(4)
    expect(llm_api_get_concurrency("openai")).toBeLessThan(llm_api_get_concurrency("anthropic"))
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
