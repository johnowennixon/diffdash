import {debug_channels} from "./lib_debug.js"
import type {LlmConfig} from "./lib_llm_config.js"
import {tell_debug} from "./lib_tell.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

export function llm_tokens_estimate_tokens_from_length({length}: {llm_config: LlmConfig; length: number}): number {
  return Math.round(length / 1.4)
}

export function llm_tokens_estimate_length_from_tokens({tokens}: {llm_config: LlmConfig; tokens: number}): number {
  return Math.round(tokens * 1.4)
}

// The model detail prices are in cents per million tokens, so divide the token-weighted total by a million
export function llm_tokens_calculate_cents({
  llm_config,
  input_tokens,
  output_tokens,
}: {
  llm_config: LlmConfig
  input_tokens: number
  output_tokens: number
}): number {
  const {cents_input, cents_output} = llm_config.llm_model_detail

  return (input_tokens * cents_input + output_tokens * cents_output) / 1_000_000
}

export function llm_tokens_debug_usage({
  name,
  llm_config,
  text,
}: {
  name: string
  llm_config: LlmConfig
  text: string
}): void {
  if (!debug_channels.llm_tokens) {
    return
  }

  const {llm_model_name} = llm_config

  const length = text.length
  const tokens = llm_tokens_estimate_tokens_from_length({llm_config, length})
  const ratio = Math.round((length / tokens) * 100) / 100

  tell_debug(`${qss(name)}: length=${length}, tokens=${tokens}, ratio=${ratio}, model=${qss(llm_model_name)}`)
}
