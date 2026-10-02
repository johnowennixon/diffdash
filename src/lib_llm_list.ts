import {abort_with_error} from "./lib_abort.js"
import {DOLLAR} from "./lib_char_punctuation.js"
import type {LlmModelDetail} from "./lib_llm_model.js"
import {stdio_write_stdout_linefeed} from "./lib_stdio_write.js"
import {tell_info, tell_warning} from "./lib_tell.js"
import {tui_none_dash} from "./lib_tui_none.js"
import type {HorizontalAlignment} from "./lib_tui_table.js"
import {LEFT, RIGHT, TuiTable} from "./lib_tui_table.js"

// A blend weighs the input and output tariffs against each other in the proportion that one
// consumer actually sends and receives, so the blended price ranks models by what they will cost
// that consumer rather than by either half of the tariff alone. The proportions differ widely:
// DiffDash and DocBot post a large document and get a short summary back, so their blends are
// dominated by the input price, while an interactive ask is the other way about, and a model that
// looks cheap on one blend can be the expensive choice on another.
export type LlmListBlend = {
  tokens_input: number
  tokens_output: number
}

export function llm_list_blend_cents({
  detail,
  llm_list_blend,
}: {
  detail: LlmModelDetail
  llm_list_blend: LlmListBlend
}): number {
  const {cents_input, cents_output} = detail
  const {tokens_input, tokens_output} = llm_list_blend

  const tokens_total = tokens_input + tokens_output

  if (tokens_total <= 0) {
    abort_with_error(`blend must have a positive token total, not ${tokens_total}`)
  }

  return (cents_input * tokens_input + cents_output * tokens_output) / tokens_total
}

// The per-token price of a coding-agent session, mirroring the ‘Token $’ formula in the ‘AI chat
// models’ Notion table so the two agree to the cent. The weights are a measured token mix from
// real sessions: nearly every token is a cached prefix read back, a little is written to the
// cache, and fresh input and output are a rounding error beside them. Reasoning tokens are
// counted in the output weight, because every provider here bills them at the output rate.
// Where a provider publishes no cache write price the write costs the input price, as the
// Notion formula also assumes. The four weights sum to 1
const LLM_LIST_TOKEN_WEIGHT_CACHE_READ = 0.9685
const LLM_LIST_TOKEN_WEIGHT_CACHE_WRITE = 0.0152
const LLM_LIST_TOKEN_WEIGHT_OUTPUT = 0.0029
const LLM_LIST_TOKEN_WEIGHT_INPUT = 0.0134

export function llm_list_token_cents(detail: LlmModelDetail): number {
  const {cents_input, cents_output, cents_cache_read} = detail
  const cents_cache_write = detail.cents_cache_write ?? cents_input

  return (
    cents_cache_read * LLM_LIST_TOKEN_WEIGHT_CACHE_READ +
    cents_cache_write * LLM_LIST_TOKEN_WEIGHT_CACHE_WRITE +
    cents_output * LLM_LIST_TOKEN_WEIGHT_OUTPUT +
    cents_input * LLM_LIST_TOKEN_WEIGHT_INPUT
  )
}

// A context window as people say it: ‘1M’, ‘500K’, ‘128K’. The catalogue already holds metric
// figures, so this is division rather than rounding
export function llm_list_context_text(context_window: number): string {
  if (context_window >= 1_000_000) {
    return `${context_window / 1_000_000}M`
  }

  return `${context_window / 1000}K`
}

export function llm_list_dollars_text(cents: number): string {
  return DOLLAR + (cents / 100).toFixed(2)
}

// Cache reads, and the token price that is mostly cache reads, run at a fraction of a cent, so two
// places would show the cheapest models as nothing at all
export function llm_list_dollars_text_fine(cents: number): string {
  return DOLLAR + (cents / 100).toFixed(3)
}

export function llm_list_models({
  llm_model_details,
  llm_list_blend,
}: {
  llm_model_details: Array<LlmModelDetail>
  llm_list_blend: LlmListBlend
}): void {
  const headings = ["NAME", "API", "CONTEXT", "INPUT", "OUTPUT", "READ", "BLEND", "TOKEN", "AAII", "REASONING"]
  const alignments: Array<HorizontalAlignment> = [LEFT, LEFT, RIGHT, RIGHT, RIGHT, RIGHT, RIGHT, RIGHT, RIGHT, LEFT]

  const table = new TuiTable({headings, alignments, compact: true})

  for (const detail of llm_model_details) {
    const {llm_model_name, llm_api_code, context_window, cents_input, cents_output, default_reasoning} = detail

    const cents_blend = llm_list_blend_cents({detail, llm_list_blend})
    const cents_token = llm_list_token_cents(detail)

    const tui_name = llm_model_name
    const tui_api = llm_api_code
    const tui_context = context_window.toString()
    const tui_input = llm_list_dollars_text(cents_input)
    const tui_output = llm_list_dollars_text(cents_output)
    const tui_read = llm_list_dollars_text_fine(detail.cents_cache_read)
    const tui_blend = llm_list_dollars_text(cents_blend)
    const tui_token = llm_list_dollars_text_fine(cents_token)
    const tui_aaii = tui_none_dash(detail.aaii_4_3_2)
    const tui_reasoning = default_reasoning ? "True" : "False"

    const row = [
      tui_name,
      tui_api,
      tui_context,
      tui_input,
      tui_output,
      tui_read,
      tui_blend,
      tui_token,
      tui_aaii,
      tui_reasoning,
    ]

    table.push(row)
  }

  stdio_write_stdout_linefeed(table.toString())

  const {tokens_input, tokens_output} = llm_list_blend

  tell_info(`This is a total of ${llm_model_details.length} models.`)
  tell_info("Prices are per million tokens; READ is the prompt-cache read price.")
  tell_info(`The blend mixes the input and output prices in the ratio ${tokens_input} to ${tokens_output}.`)
  tell_info("TOKEN weights the prices as a coding-agent session spends them, mostly on cache reads.")
  tell_info("AAII is the Artificial Analysis Intelligence Index, version 4.3.2.")
  tell_warning("Prices are best effort and are liable to change - always double-check with your LLM API provider.")
}
