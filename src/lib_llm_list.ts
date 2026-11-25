import {ansi_bold} from "./lib_ansi.js"
import {COMMA, DOLLAR, SPACE} from "./lib_char_punctuation.js"
import {english_count} from "./lib_english.js"
import type {LlmApiCode} from "./lib_llm_api.js"
import {llm_api_get_api_key} from "./lib_llm_api.js"
import type {LlmModelDetail} from "./lib_llm_model.js"
import {stdio_write_stdout_linefeed} from "./lib_stdio_write.js"
import {tell_info, tell_warning} from "./lib_tell.js"
import {tui_none_dash} from "./lib_tui_none.js"
import type {HorizontalAlignment} from "./lib_tui_table.js"
import {LEFT, RIGHT, TUI_TABLE_STYLE_COMPACT, TuiTable} from "./lib_tui_table.js"

// The cost of a million input tokens loaded with the output that one consumer typically gets back
// for them, so models rank by what that consumer’s work will cost rather than by either half of the
// tariff alone. The proportions differ widely: a commit message or documentation generator posts a
// large document and gets a short summary back, while an interactive ask is the other way about, and a model that looks cheap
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

// The per-token price of a coding-agent session. The weights are a measured token mix from
// real sessions: nearly every token is a cached prefix read back, a little is written to the
// cache, and fresh input and output are a rounding error beside them. Reasoning tokens are
// counted in the output weight, because every provider here bills them at the output rate.
// Where a provider publishes no cache write price the write costs the input price. The four
// weights sum to 1
const LLM_LIST_CODING_WEIGHT_CACHE_READ = 0.9685
const LLM_LIST_CODING_WEIGHT_CACHE_WRITE = 0.0152
const LLM_LIST_CODING_WEIGHT_OUTPUT = 0.0029
const LLM_LIST_CODING_WEIGHT_INPUT = 0.0134

type LlmListCodingRates = {
  cents_input: number
  cents_output: number
  cents_cache_read: number
  cents_cache_write: number
}

function llm_list_coding_weigh(rates: LlmListCodingRates): number {
  return (
    rates.cents_cache_read * LLM_LIST_CODING_WEIGHT_CACHE_READ +
    rates.cents_cache_write * LLM_LIST_CODING_WEIGHT_CACHE_WRITE +
    rates.cents_output * LLM_LIST_CODING_WEIGHT_OUTPUT +
    rates.cents_input * LLM_LIST_CODING_WEIGHT_INPUT
  )
}

function llm_list_coding_blend({standard, above, share}: {standard: number; above: number; share: number}): number {
  return standard * (1 - share) + above * share
}

// A session’s requests grow from an empty prompt to a full context window, so their input sizes are
// taken as spread evenly over that range, and those past a price breakpoint pay its higher rates.
// Fresh input, cache writes and output arrive in about the same amount on every request, so the share
// of them at the higher rates is the share of requests past the breakpoint. A cache read is the
// request’s whole prefix, so its share is weighted by size, which counts the large requests for more
export function llm_list_coding_cents(detail: LlmModelDetail): number {
  const {cents_input, cents_output, cents_cache_read, context_window_input, price_breakpoint} = detail
  const cents_cache_write = detail.cents_cache_write ?? cents_input
  const standard = {cents_input, cents_output, cents_cache_read, cents_cache_write}

  if (price_breakpoint === undefined) {
    return llm_list_coding_weigh(standard)
  }

  const ratio = Math.min(price_breakpoint.input_tokens / context_window_input, 1)
  const share_requests = 1 - ratio
  const share_tokens = 1 - ratio * ratio

  return llm_list_coding_weigh({
    cents_input: llm_list_coding_blend({
      standard: cents_input,
      above: price_breakpoint.cents_input,
      share: share_requests,
    }),
    cents_output: llm_list_coding_blend({
      standard: cents_output,
      above: price_breakpoint.cents_output,
      share: share_requests,
    }),
    cents_cache_read: llm_list_coding_blend({
      standard: cents_cache_read,
      above: price_breakpoint.cents_cache_read,
      share: share_tokens,
    }),
    cents_cache_write: llm_list_coding_blend({
      standard: cents_cache_write,
      above: price_breakpoint.cents_cache_write ?? price_breakpoint.cents_input,
      share: share_requests,
    }),
  })
}

// Cheapest first. The sort is stable, so models at the same price keep their catalogue order
export function llm_list_sort_coding(llm_model_details: Array<LlmModelDetail>): Array<LlmModelDetail> {
  return llm_model_details.toSorted((a, b) => llm_list_coding_cents(a) - llm_list_coding_cents(b))
}

// Highest score first. A model Artificial Analysis has not scored counts as below every score, so
// it goes to the end, and the stable sort keeps equal scores in catalogue order
export function llm_list_sort_aaii(llm_model_details: Array<LlmModelDetail>): Array<LlmModelDetail> {
  return llm_model_details.toSorted((a, b) => (b.aaii_5_0_1 ?? -1) - (a.aaii_5_0_1 ?? -1))
}

// Case-insensitive, matching anywhere in the model name or in the API code of any of its routes, in catalogue order
export function llm_list_filter_text({
  llm_model_details,
  text,
}: {
  llm_model_details: Array<LlmModelDetail>
  text: string
}): Array<LlmModelDetail> {
  const needle = text.toLowerCase()

  return llm_model_details.filter(
    (detail) =>
      detail.llm_model_name.toLowerCase().includes(needle) ||
      detail.routes.some((route) => route.llm_api_code.toLowerCase().includes(needle)),
  )
}

// The APIs this machine holds a key for, read once for a whole listing rather than once per row,
// because each key may have to be decrypted from the credential store
export function llm_list_keyed_apis(llm_model_details: Array<LlmModelDetail>): Set<LlmApiCode> {
  const llm_api_codes = new Set(llm_model_details.flatMap((detail) => detail.routes.map((route) => route.llm_api_code)))

  return new Set([...llm_api_codes].filter((llm_api_code) => llm_api_get_api_key(llm_api_code) !== null))
}

// Every route’s API code, in the order the routes are tried, with the one this machine would use in
// bold. That is the first route whose key is present, the same choice llm_access_choose makes
export function llm_list_routes_text({
  detail,
  keyed_apis,
}: {
  detail: LlmModelDetail
  keyed_apis: Set<LlmApiCode>
}): string {
  const chosen = detail.routes.find((route) => keyed_apis.has(route.llm_api_code))

  return detail.routes
    .map((route) => (route === chosen ? ansi_bold(route.llm_api_code) : route.llm_api_code))
    .join(COMMA + SPACE)
}

// A context window as people say it: ‘1M’, ‘500K’, ‘128K’. The catalogue already holds metric
// figures, so this is division rather than rounding
export function llm_list_context_text(context_window_input: number): string {
  if (context_window_input >= 1_000_000) {
    return `${context_window_input / 1_000_000}M`
  }

  return `${context_window_input / 1000}K`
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
  const headings = ["NAME", "API", "CONTEXT", "BREAKPOINT", "REASONING", "AAII", "INPUT", "OUTPUT", "READ", "CODING"]
  const alignments: Array<HorizontalAlignment> = [LEFT, LEFT, RIGHT, RIGHT, LEFT, RIGHT, RIGHT, RIGHT, RIGHT, RIGHT]

  if (loaded !== undefined) {
    headings.push(loaded.heading)
    alignments.push(RIGHT)
  }

  const table = new TuiTable({headings, alignments, style: TUI_TABLE_STYLE_COMPACT})

  const keyed_apis = llm_list_keyed_apis(llm_model_details)

  for (const detail of llm_model_details) {
    const {llm_model_name, context_window_input, cents_input, cents_output, default_reasoning} = detail

    const tui_name = llm_model_name
    const tui_api = llm_list_routes_text({detail, keyed_apis})
    const tui_context = context_window_input.toString()
    const tui_breakpoint = tui_none_dash(detail.price_breakpoint?.input_tokens)
    const tui_reasoning = default_reasoning ? "True" : "False"
    const tui_aaii = tui_none_dash(detail.aaii_5_0_1)
    const tui_input = llm_list_dollars_text(cents_input)
    const tui_output = llm_list_dollars_text(cents_output)
    const tui_read = llm_list_dollars_text_fine(detail.cents_cache_read)
    const tui_coding = llm_list_dollars_text_fine(llm_list_coding_cents(detail))

    const row = [
      tui_name,
      tui_api,
      tui_context,
      tui_breakpoint,
      tui_reasoning,
      tui_aaii,
      tui_input,
      tui_output,
      tui_read,
      tui_coding,
    ]

    if (loaded !== undefined) {
      row.push(llm_list_dollars_text(loaded.cents(detail)))
    }

    table.push(row)
  }

  stdio_write_stdout_linefeed(table.toString())

  tell_info(`This is a total of ${english_count("model", llm_model_details.length)}.`)
  tell_info("API lists each model’s routes in the order they are tried, with the one used here in bold.")
  tell_info("AAII is the Artificial Analysis Intelligence Index, version 5.0.1.")
  tell_info("Prices are per million tokens; READ is the prompt-cache read price.")
  tell_info("A request whose input is over BREAKPOINT tokens pays higher prices than INPUT, OUTPUT and READ.")
  tell_info("CODING weights the prices as a coding-agent session spends them, mostly on cache reads.")
  tell_info("CODING assumes a session’s input sizes run evenly from nothing to the context window.")

  if (loaded !== undefined) {
    tell_info(
      `${loaded.heading} is the cost of a million input tokens loaded with the output they typically bring back.`,
    )
  }

  tell_warning("Prices are best effort and are liable to change - always double-check with your LLM API provider.")
}
