import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {llm_access_available} from "../src/lib_llm_access.js"
import type {LlmModelDetail} from "../src/lib_llm_model.js"

const llm_model_details: Array<LlmModelDetail> = [
  {
    llm_model_name: "gpt-test",
    llm_model_code: "gpt-test-1",
    llm_api_code: "openai",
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
    provider_options: undefined,
  },
]

const llm_model_name = "gpt-test"

let saved_api_key: string | undefined

beforeAll(() => {
  saved_api_key = process.env["OPENAI_API_KEY"]
  process.env["OPENAI_API_KEY"] = "test-key"
})

afterAll(() => {
  if (saved_api_key === undefined) {
    delete process.env["OPENAI_API_KEY"]
  } else {
    process.env["OPENAI_API_KEY"] = saved_api_key
  }
})

describe("llm_access_available", () => {
  test("is available with a key and no filters", () => {
    expect(llm_access_available({llm_model_details, llm_model_name})).toBe(true)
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
})
