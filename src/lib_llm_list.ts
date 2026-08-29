import {abort_with_error} from "./lib_abort.js"
import {DOLLAR} from "./lib_char_punctuation.js"
import type {LlmModelDetail} from "./lib_llm_model.js"
import {stdio_write_stdout_linefeed} from "./lib_stdio_write.js"
import {tell_info, tell_warning} from "./lib_tell.js"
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

export function llm_list_models({
  llm_model_details,
  llm_list_blend,
}: {
  llm_model_details: Array<LlmModelDetail>
  llm_list_blend: LlmListBlend
}): void {
  const headings = ["NAME", "API", "CONTEXT", "INPUT", "OUTPUT", "BLEND", "REASONING"]
  const alignments: Array<HorizontalAlignment> = [LEFT, LEFT, RIGHT, RIGHT, RIGHT, RIGHT, LEFT]

  const table = new TuiTable({headings, alignments, compact: true})

  for (const detail of llm_model_details) {
    const {llm_model_name, llm_api_code, context_window, cents_input, cents_output, default_reasoning} = detail

    const cents_blend = llm_list_blend_cents({detail, llm_list_blend})

    const tui_name = llm_model_name
    const tui_api = llm_api_code
    const tui_context = context_window.toString()
    const tui_input = DOLLAR + (cents_input / 100).toFixed(2)
    const tui_output = DOLLAR + (cents_output / 100).toFixed(2)
    const tui_blend = DOLLAR + (cents_blend / 100).toFixed(2)
    const tui_reasoning = default_reasoning ? "True" : "False"

    const row = [tui_name, tui_api, tui_context, tui_input, tui_output, tui_blend, tui_reasoning]

    table.push(row)
  }

  stdio_write_stdout_linefeed(table.toString())

  const {tokens_input, tokens_output} = llm_list_blend

  tell_info(`This is a total of ${llm_model_details.length} models.`)
  tell_info("Prices are per million tokens.")
  tell_info(`The blend mixes the input and output prices in the ratio ${tokens_input} to ${tokens_output}.`)
  tell_warning("Prices are best effort and are liable to change - always double-check with your LLM API provider.")
}
