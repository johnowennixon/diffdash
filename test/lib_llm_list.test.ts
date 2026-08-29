import {describe, expect, test} from "#test-harness"

import {llm_list_blend_cents} from "../src/lib_llm_list.js"
import type {LlmModelDetail} from "../src/lib_llm_model.js"

const detail: LlmModelDetail = {
  llm_model_name: "test-model",
  llm_model_code: "test-model",
  llm_api_code: "openai",
  context_window: 128_000,
  max_output_tokens: 16_000,
  cents_input: 100,
  cents_output: 400,
  default_reasoning: false,
  has_structured_json: true,
  recommended_temperature: undefined,
  provider_options: undefined,
}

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
