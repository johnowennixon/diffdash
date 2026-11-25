import {afterAll, beforeAll, describe, expect, spyOn, test} from "#test-harness"

import * as abort from "../src/lib_abort.js"
import {llm_access_available, llm_access_choose, llm_access_get} from "../src/lib_llm_access.js"
import type {LlmModelDetail} from "../src/lib_llm_model.js"

function make_detail(llm_model_name: string, routes: LlmModelDetail["routes"]): LlmModelDetail {
  return {
    llm_model_name,
    routes,
    context_window_input: 128_000,
    max_output_tokens: 16_384,
    cents_input: 100,
    cents_output: 400,
    cents_cache_read: 10,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 30,
    aaii_5_0_1: 20,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
  }
}

const OPENROUTER_OPTIONS = {openrouter: {provider: {only: ["anthropic"]}}}

const llm_model_details: Array<LlmModelDetail> = [
  make_detail("gpt-test", [{llm_api_code: "openai", llm_model_code: "gpt-test-1", provider_options: undefined}]),
  make_detail("claude-test", [
    {llm_api_code: "anthropic", llm_model_code: "claude-test-1", provider_options: undefined},
    {llm_api_code: "openrouter", llm_model_code: "anthropic/claude-test.1", provider_options: OPENROUTER_OPTIONS},
  ]),
  make_detail("gemini-test", [
    {llm_api_code: "google", llm_model_code: "gemini-test", provider_options: undefined},
    {llm_api_code: "deepseek", llm_model_code: "gemini-test-elsewhere", provider_options: undefined},
  ]),
]

const llm_model_name = "gpt-test"

// Every key the details name is set here, so no test reads the machine’s credential store. An
// empty value counts as a missing key
const TEST_KEYS: Record<string, string> = {
  OPENAI_API_KEY: "test-key",
  ANTHROPIC_API_KEY: "",
  OPENROUTER_API_KEY: "test-router-key",
  GEMINI_API_KEY: "",
  DEEPSEEK_API_KEY: "",
}

const saved_keys = new Map<string, string | undefined>()

class AbortCalled extends Error {}

const abort_spy = spyOn(abort, "abort_with_error").mockImplementation((message: string) => {
  throw new AbortCalled(message)
})

beforeAll(() => {
  for (const [name, value] of Object.entries(TEST_KEYS)) {
    saved_keys.set(name, process.env[name])
    process.env[name] = value
  }
})

afterAll(() => {
  abort_spy.mockRestore()

  for (const [name, value] of saved_keys) {
    if (value === undefined) {
      delete process.env[name]
    } else {
      process.env[name] = value
    }
  }
})

function detail_named(name: string): LlmModelDetail {
  const found = llm_model_details.find((detail) => detail.llm_model_name === name)

  if (found === undefined) {
    throw new Error(`No test detail named ${name}`)
  }

  return found
}

describe("llm_access_choose", () => {
  test("takes the first route when its key is present", () => {
    expect(llm_access_choose(detail_named("gpt-test"))).toEqual({
      llm_model_code: "gpt-test-1",
      llm_api_code: "openai",
      llm_api_key: "test-key",
      provider_options: undefined,
    })
  })

  test("falls back to a later route when the first route’s key is missing", () => {
    expect(llm_access_choose(detail_named("claude-test"))).toEqual({
      llm_model_code: "anthropic/claude-test.1",
      llm_api_code: "openrouter",
      llm_api_key: "test-router-key",
      provider_options: OPENROUTER_OPTIONS,
    })
  })

  test("returns null when no route has a key", () => {
    expect(llm_access_choose(detail_named("gemini-test"))).toBeNull()
  })
})

describe("llm_access_get", () => {
  test("returns the chosen route", () => {
    expect(llm_access_get({llm_model_details, llm_model_name: "claude-test"}).llm_api_code).toBe("openrouter")
  })

  test("names every route’s key when none is present", () => {
    expect(() => llm_access_get({llm_model_details, llm_model_name: "gemini-test"})).toThrow(
      "Please set one of the environment variables ‘GEMINI_API_KEY’, ‘DEEPSEEK_API_KEY’",
    )
  })
})

describe("llm_access_available", () => {
  test("is available with a key and no filters", () => {
    expect(llm_access_available({llm_model_details, llm_model_name})).toBe(true)
  })

  test("is available through a fallback route, and unavailable with no key at all", () => {
    expect(llm_access_available({llm_model_details, llm_model_name: "claude-test"})).toBe(true)
    expect(llm_access_available({llm_model_details, llm_model_name: "gemini-test"})).toBe(false)
  })

  test("include matches the API code or the model name", () => {
    expect(llm_access_available({llm_model_details, llm_model_name, llm_include: "openai"})).toBe(true)
    expect(llm_access_available({llm_model_details, llm_model_name, llm_include: "gpt"})).toBe(true)
    expect(llm_access_available({llm_model_details, llm_model_name, llm_include: "claude"})).toBe(false)
  })

  test("excludes match the API code as well as the model name", () => {
    expect(llm_access_available({llm_model_details, llm_model_name, llm_excludes: ["openai"]})).toBe(false)
    expect(llm_access_available({llm_model_details, llm_model_name, llm_excludes: ["gpt"]})).toBe(false)
    expect(llm_access_available({llm_model_details, llm_model_name, llm_excludes: ["claude"]})).toBe(true)
    expect(llm_access_available({llm_model_details, llm_model_name, llm_excludes: ["claude", "openai"]})).toBe(false)
  })

  test("filters by the API code of the route that would be used, not the first", () => {
    const name = "claude-test"

    expect(llm_access_available({llm_model_details, llm_model_name: name, llm_include: "openrouter"})).toBe(true)
    expect(llm_access_available({llm_model_details, llm_model_name: name, llm_include: "anthropic"})).toBe(false)
    expect(llm_access_available({llm_model_details, llm_model_name: name, llm_excludes: ["openrouter"]})).toBe(false)
    expect(llm_access_available({llm_model_details, llm_model_name: name, llm_excludes: ["anthropic"]})).toBe(true)
  })
})
