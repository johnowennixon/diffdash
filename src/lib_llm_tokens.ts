import {debug_channels} from "./lib_debug.js"
import type {LlmConfig} from "./lib_llm_config.js"
import {tell_debug} from "./lib_tell.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

// A realistic characters-per-token figure, measured at around 3.6 to 1 across real diffs and generated
// messages. Used as the default for the usage and cost estimates, where matching actual provider usage
// matters; individual models can override it via their chars_per_token detail.
const ESTIMATE_CHARS_PER_TOKEN = 3.6

// The characters-per-token figure to use for a model: its own override if set, otherwise the measured default
function llm_tokens_chars_per_token({llm_config}: {llm_config: LlmConfig}): number {
  return llm_config.llm_model_detail.chars_per_token ?? ESTIMATE_CHARS_PER_TOKEN
}

export function llm_tokens_estimate_tokens_from_characters({
  llm_config,
  characters,
}: {
  llm_config: LlmConfig
  characters: number
}): number {
  return Math.round(characters / llm_tokens_chars_per_token({llm_config}))
}

export function llm_tokens_estimate_characters_from_tokens({
  llm_config,
  tokens,
}: {
  llm_config: LlmConfig
  tokens: number
}): number {
  return Math.round(tokens * llm_tokens_chars_per_token({llm_config}))
}

// The cost of one request. A provider with a price breakpoint charges its higher rates for the whole
// of a request whose input passes it, so a run of requests has to be priced request by request and
// the costs added, because a total can not show which requests passed the breakpoint. The model detail
// prices are in cents per million tokens, so divide the token-weighted total by a million
export function llm_tokens_calculate_cents({
  llm_config,
  input_tokens,
  output_tokens,
}: {
  llm_config: LlmConfig
  input_tokens: number
  output_tokens: number
}): number {
  const {llm_model_detail} = llm_config
  const {price_breakpoint} = llm_model_detail

  const above = price_breakpoint !== undefined && input_tokens > price_breakpoint.input_tokens
  const {cents_input, cents_output} = above ? price_breakpoint : llm_model_detail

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
  const tokens = llm_tokens_estimate_tokens_from_characters({llm_config, characters: length})
  const ratio = Math.round((length / tokens) * 100) / 100

  tell_debug(`${qss(name)}: length=${length}, tokens=${tokens}, ratio=${ratio}, model=${qss(llm_model_name)}`)
}
