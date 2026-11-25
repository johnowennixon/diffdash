import {afterAll, beforeAll, describe, expect, spyOn, test} from "#test-harness"

import * as abort from "../src/lib_abort.js"
import {llm_config_get, llm_config_get_all} from "../src/lib_llm_config.js"
import type {LlmModelDetail} from "../src/lib_llm_model.js"

function make_detail(llm_model_name: string): LlmModelDetail {
  return {
    llm_model_name,
    routes: [{llm_api_code: "openai", llm_model_code: `${llm_model_name}-1`, provider_options: undefined}],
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

const llm_model_details: Array<LlmModelDetail> = [make_detail("gpt-alpha"), make_detail("gpt-beta")]

class AbortCalled extends Error {}

let saved_api_key: string | undefined

const abort_spy = spyOn(abort, "abort_with_error").mockImplementation((message: string) => {
  throw new AbortCalled(message)
})

beforeAll(() => {
  saved_api_key = process.env["OPENAI_API_KEY"]
  process.env["OPENAI_API_KEY"] = "test-key"
})

afterAll(() => {
  abort_spy.mockRestore()

  if (saved_api_key === undefined) {
    delete process.env["OPENAI_API_KEY"]
  } else {
    process.env["OPENAI_API_KEY"] = saved_api_key
  }
})

describe("llm_config_get_all", () => {
  test("leaves out each model named in the excludes", () => {
    const names = llm_config_get_all({llm_model_details, llm_excludes: ["alpha"]}).map(
      (config) => config.llm_model_name,
    )
    expect(names).toEqual(["gpt-beta"])
  })

  test("refuses excludes written in the old comma-separated form", () => {
    expect(() => llm_config_get_all({llm_model_details, llm_excludes: ["alpha,beta"]})).toThrow(
      "Models to exclude must be separated by spaces, not commas: ‘alpha,beta’",
    )
  })
})

describe("llm_config_get", () => {
  const NAME = "LLM_CONFIG_CONTEXT_WINDOW_INPUT"

  function effective(value: string | undefined): number {
    const saved = process.env[NAME]

    if (value === undefined) {
      delete process.env[NAME]
    } else {
      process.env[NAME] = value
    }

    try {
      return llm_config_get({llm_model_details, llm_model_name: "gpt-alpha"}).effective_context_window_input
    } finally {
      if (saved === undefined) {
        delete process.env[NAME]
      } else {
        process.env[NAME] = saved
      }
    }
  }

  test("takes the model’s input window when the environment sets no limit", () => {
    expect(effective(undefined)).toBe(128_000)
  })

  test("lowers the input window to a smaller limit from the environment, but never raises it", () => {
    expect(effective("50000")).toBe(50_000)
    expect(effective("500000")).toBe(128_000)
  })
})
