import {describe, expect, test} from "#test-harness"

import {
  llm_list_blend_cents,
  llm_list_context_text,
  llm_list_dollars_text,
  llm_list_dollars_text_fine,
  llm_list_token_cents,
} from "../src/lib_llm_list.js"
import type {LlmModelDetail} from "../src/lib_llm_model.js"

const detail: LlmModelDetail = {
  llm_model_name: "test-model",
  llm_model_code: "test-model",
  llm_api_code: "openai",
  context_window: 128_000,
  max_output_tokens: 16_000,
  cents_input: 100,
  cents_output: 400,
  cents_cache_read: 100,
  cents_cache_write: undefined,
  aaii_4_3: 30,
  default_reasoning: false,
  has_structured_json: true,
  recommended_temperature: undefined,
  provider_options: undefined,
}

describe("llm_list_token_cents", () => {
  test("matches the Notion Token $ formula when both cache prices are known", () => {
    // Opus 5 in dollars: 0.5 × 0.98 + 10 × 0.016 + 25 × 0.003 + 5 × 0.001 = 0.73
    const opus: LlmModelDetail = {
      ...detail,
      cents_input: 500,
      cents_output: 2500,
      cents_cache_read: 50,
      cents_cache_write: 1000,
    }

    expect(llm_list_token_cents(opus)).toBeCloseTo(73, 6)
  })

  test("falls back to the input price for an undefined cache write, as the formula does", () => {
    // 100 × 0.98 (read) + 100 × 0.016 (write falls back to input) + 400 × 0.003 + 100 × 0.001
    expect(llm_list_token_cents(detail)).toBeCloseTo(100.9, 6)
    expect(llm_list_token_cents({...detail, cents_cache_read: 10})).toBeCloseTo(12.7, 6)
  })
})

describe("llm_list_context_text", () => {
  test("says the window the way people do", () => {
    expect(llm_list_context_text(1_000_000)).toBe("1M")
    expect(llm_list_context_text(500_000)).toBe("500K")
    expect(llm_list_context_text(128_000)).toBe("128K")
    expect(llm_list_context_text(260_000)).toBe("260K")
  })
})

describe("llm_list_dollars_text", () => {
  test("shows cents per million as dollars to two places, or three for the fine form", () => {
    expect(llm_list_dollars_text(73)).toBe("$0.73")
    expect(llm_list_dollars_text(1000)).toBe("$10.00")
    expect(llm_list_dollars_text(0.3)).toBe("$0.00")
    expect(llm_list_dollars_text_fine(0.3)).toBe("$0.003")
    expect(llm_list_dollars_text_fine(73)).toBe("$0.730")
  })
})

describe("llm_list_blend_cents", () => {
  test("weights the two prices by the token counts", () => {
    expect(llm_list_blend_cents({detail, llm_list_blend: {tokens_input: 3, tokens_output: 1}})).toBe(175)
  })

  test("gives the input price when nothing is sent back", () => {
    expect(llm_list_blend_cents({detail, llm_list_blend: {tokens_input: 1, tokens_output: 0}})).toBe(100)
  })

  test("gives the output price when nothing is sent in", () => {
    expect(llm_list_blend_cents({detail, llm_list_blend: {tokens_input: 0, tokens_output: 1}})).toBe(400)
  })

  test("an output-heavy blend costs more than an input-heavy one", () => {
    const input_heavy = llm_list_blend_cents({detail, llm_list_blend: {tokens_input: 10, tokens_output: 1}})
    const output_heavy = llm_list_blend_cents({detail, llm_list_blend: {tokens_input: 1, tokens_output: 10}})

    expect(output_heavy).toBeGreaterThan(input_heavy)
  })
})
