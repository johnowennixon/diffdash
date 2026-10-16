import {describe, expect, test} from "#test-harness"

import type {LlmConfig} from "../src/lib_llm_config.js"
import type {LlmModelDetail, LlmModelPriceBreakpoint} from "../src/lib_llm_model.js"
import {
  llm_tokens_calculate_cents,
  llm_tokens_estimate_characters_from_tokens,
  llm_tokens_estimate_tokens_from_characters,
} from "../src/lib_llm_tokens.js"

function make_config({
  chars_per_token,
  cents_input,
  cents_output,
  price_breakpoint,
}: {
  chars_per_token?: number
  cents_input: number
  cents_output: number
  price_breakpoint?: LlmModelPriceBreakpoint
}): LlmConfig {
  const llm_model_detail = {
    chars_per_token,
    cents_input,
    cents_output,
    price_breakpoint,
  } as unknown as LlmModelDetail

  return {llm_model_detail} as unknown as LlmConfig
}

describe("llm_tokens_estimate_tokens_from_characters", () => {
  test("uses the per-model chars-per-token override", () => {
    const llm_config = make_config({chars_per_token: 4, cents_input: 0, cents_output: 0})
    expect(llm_tokens_estimate_tokens_from_characters({llm_config, characters: 40})).toBe(10)
  })

  test("falls back to the 3.6 default when no override is set", () => {
    const llm_config = make_config({cents_input: 0, cents_output: 0})
    expect(llm_tokens_estimate_tokens_from_characters({llm_config, characters: 36})).toBe(10)
  })

  test("rounds the result", () => {
    const llm_config = make_config({chars_per_token: 3, cents_input: 0, cents_output: 0})
    expect(llm_tokens_estimate_tokens_from_characters({llm_config, characters: 10})).toBe(3)
  })
})

describe("llm_tokens_estimate_characters_from_tokens", () => {
  test("multiplies tokens by the override ratio", () => {
    const llm_config = make_config({chars_per_token: 4, cents_input: 0, cents_output: 0})
    expect(llm_tokens_estimate_characters_from_tokens({llm_config, tokens: 10})).toBe(40)
  })

  test("rounds when using the default ratio", () => {
    const llm_config = make_config({cents_input: 0, cents_output: 0})
    expect(llm_tokens_estimate_characters_from_tokens({llm_config, tokens: 10})).toBe(36)
  })
})

describe("llm_tokens_calculate_cents", () => {
  test("weights input and output tokens by their cent rates per million", () => {
    const llm_config = make_config({cents_input: 500, cents_output: 2500})
    expect(llm_tokens_calculate_cents({llm_config, input_tokens: 1_000_000, output_tokens: 1_000_000})).toBe(3000)
  })

  test("returns zero for no tokens", () => {
    const llm_config = make_config({cents_input: 500, cents_output: 2500})
    expect(llm_tokens_calculate_cents({llm_config, input_tokens: 0, output_tokens: 0})).toBe(0)
  })

  const price_breakpoint: LlmModelPriceBreakpoint = {
    input_tokens: 100_000,
    cents_input: 1000,
    cents_output: 7500,
    cents_cache_read: 100,
    cents_cache_write: undefined,
  }

  test("prices a request at the standard rates up to and including the breakpoint", () => {
    const llm_config = make_config({cents_input: 500, cents_output: 2500, price_breakpoint})
    expect(llm_tokens_calculate_cents({llm_config, input_tokens: 100_000, output_tokens: 1000})).toBe(52.5)
  })

  // Output pays the higher rate too, since the provider reprices the whole request
  test("prices the whole of a request whose input passes the breakpoint at the higher rates", () => {
    const llm_config = make_config({cents_input: 500, cents_output: 2500, price_breakpoint})
    expect(llm_tokens_calculate_cents({llm_config, input_tokens: 100_001, output_tokens: 1000})).toBeCloseTo(107.501, 6)
  })

  test("uses the standard rates for a model with no breakpoint, however large the request", () => {
    const llm_config = make_config({cents_input: 500, cents_output: 2500})
    expect(llm_tokens_calculate_cents({llm_config, input_tokens: 1_000_000, output_tokens: 0})).toBe(500)
  })
})
