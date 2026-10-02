import {DOLLAR} from "./lib_char_punctuation.js"
import type {LlmModelDetail} from "./lib_llm_model.js"
import {stdio_write_stdout_linefeed} from "./lib_stdio_write.js"
import {tell_info, tell_warning} from "./lib_tell.js"
import {tui_none_dash} from "./lib_tui_none.js"
import type {HorizontalAlignment} from "./lib_tui_table.js"
import {LEFT, RIGHT, TuiTable} from "./lib_tui_table.js"

// The cost of a million input tokens loaded with the output that one consumer typically gets back
// for them, so models rank by what that consumer’s work will cost rather than by either half of the
// tariff alone. The proportions differ widely: DiffDash and DocBot post a large document and get a
// short summary back, while an interactive ask is the other way about, and a model that looks cheap
// for one consumer can be the expensive choice for another
export type LlmListLoadedCents = (detail: LlmModelDetail) => number

// The loaded column is headed by the name of the consumer whose work it prices
export type LlmListLoaded = {
  heading: string
  cents: LlmListLoadedCents
}

export function llm_list_loaded_cents({
  detail,
  output_per_input,
}: {
  detail: LlmModelDetail
  output_per_input: number
}): number {
  return detail.cents_input + detail.cents_output * output_per_input
}

// The per-token price of a coding-agent session, mirroring the ‘Token $’ formula in the ‘AI chat
// models’ Notion table so the two agree to the cent. The weights are a measured token mix from
// real sessions: nearly every token is a cached prefix read back, a little is written to the
// cache, and fresh input and output are a rounding error beside them. Reasoning tokens are
// counted in the output weight, because every provider here bills them at the output rate.
// Where a provider publishes no cache write price the write costs the input price, as the
// Notion formula also assumes. The four weights sum to 1
const LLM_LIST_CODING_WEIGHT_CACHE_READ = 0.9685
const LLM_LIST_CODING_WEIGHT_CACHE_WRITE = 0.0152
const LLM_LIST_CODING_WEIGHT_OUTPUT = 0.0029
const LLM_LIST_CODING_WEIGHT_INPUT = 0.0134

export function llm_list_coding_cents(detail: LlmModelDetail): number {
  const {cents_input, cents_output, cents_cache_read} = detail
  const cents_cache_write = detail.cents_cache_write ?? cents_input

  return (
    cents_cache_read * LLM_LIST_CODING_WEIGHT_CACHE_READ +
    cents_cache_write * LLM_LIST_CODING_WEIGHT_CACHE_WRITE +
    cents_output * LLM_LIST_CODING_WEIGHT_OUTPUT +
    cents_input * LLM_LIST_CODING_WEIGHT_INPUT
  )
}

// Cheapest first. The sort is stable, so models at the same price keep their catalogue order
export function llm_list_sort_coding(llm_model_details: Array<LlmModelDetail>): Array<LlmModelDetail> {
  return llm_model_details.toSorted((a, b) => llm_list_coding_cents(a) - llm_list_coding_cents(b))
}

// Highest score first. A model Artificial Analysis has not scored counts as below every score, so
// it goes to the end, and the stable sort keeps equal scores in catalogue order
export function llm_list_sort_aaii(llm_model_details: Array<LlmModelDetail>): Array<LlmModelDetail> {
  return llm_model_details.toSorted((a, b) => (b.aaii_4_3_2 ?? -1) - (a.aaii_4_3_2 ?? -1))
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

// Cache reads, and the coding price that is mostly cache reads, run at a fraction of a cent, so two
// places would show the cheapest models as nothing at all
export function llm_list_dollars_text_fine(cents: number): string {
  return DOLLAR + (cents / 100).toFixed(3)
}

// A caller with no particular workload of its own passes no loaded column, leaving the CODING
// column, which prices a coding agent’s work, as the only computed price
export function llm_list_models({
  llm_model_details,
  loaded,
}: {
  llm_model_details: Array<LlmModelDetail>
  loaded: LlmListLoaded | undefined
}): void {
  const headings = ["NAME", "API", "CONTEXT", "INPUT", "OUTPUT", "READ"]
  const alignments: Array<HorizontalAlignment> = [LEFT, LEFT, RIGHT, RIGHT, RIGHT, RIGHT]

  if (loaded !== undefined) {
    headings.push(loaded.heading)
    alignments.push(RIGHT)
  }

  headings.push("CODING", "AAII", "REASONING")
  alignments.push(RIGHT, RIGHT, LEFT)

  const table = new TuiTable({headings, alignments, compact: true})

  for (const detail of llm_model_details) {
    const {llm_model_name, llm_api_code, context_window, cents_input, cents_output, default_reasoning} = detail

    const tui_name = llm_model_name
    const tui_api = llm_api_code
    const tui_context = context_window.toString()
    const tui_input = llm_list_dollars_text(cents_input)
    const tui_output = llm_list_dollars_text(cents_output)
    const tui_read = llm_list_dollars_text_fine(detail.cents_cache_read)
    const tui_coding = llm_list_dollars_text_fine(llm_list_coding_cents(detail))
    const tui_aaii = tui_none_dash(detail.aaii_4_3_2)
    const tui_reasoning = default_reasoning ? "True" : "False"

    const row = [tui_name, tui_api, tui_context, tui_input, tui_output, tui_read]

    if (loaded !== undefined) {
      row.push(llm_list_dollars_text(loaded.cents(detail)))
    }

    row.push(tui_coding, tui_aaii, tui_reasoning)

    table.push(row)
  }

  stdio_write_stdout_linefeed(table.toString())

  tell_info(`This is a total of ${llm_model_details.length} models.`)
  tell_info("Prices are per million tokens; READ is the prompt-cache read price.")

  if (loaded !== undefined) {
    tell_info(
      `${loaded.heading} is the cost of a million input tokens loaded with the output they typically bring back.`,
    )
  }

  tell_info("CODING weights the prices as a coding-agent session spends them, mostly on cache reads.")
  tell_info("AAII is the Artificial Analysis Intelligence Index, version 4.3.2.")
  tell_warning("Prices are best effort and are liable to change - always double-check with your LLM API provider.")
}
