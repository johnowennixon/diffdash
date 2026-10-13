import type {LlmListLoaded} from "./lib_llm_list.js"
import {llm_list_loaded_cents} from "./lib_llm_list.js"
import type {LlmModelDetail, LlmModelName} from "./lib_llm_model.js"
import {llm_model_get_choices, llm_model_get_details} from "./lib_llm_model.js"
import type {ToolConfigDefault, ToolConfigValue} from "./lib_tool_config.js"
import {tool_config_default_get} from "./lib_tool_config.js"

const model_name_default: LlmModelName = "gpt-4.1-mini"
const model_name_options: Array<LlmModelName> = [
  "claude-haiku-5.5-none",
  "deepseek-v4.1-flash", // apparently the best so far, but not fully tested
  "gemini-3.5-flash-lite",
  "gpt-4.1-mini", // the default
  "gpt-4.1-mini@openai", // the default, via OpenRouter
  "gpt-5-mini-minimal",
  // Promising but not fully tested. In September 2026 it wrote a well-formed message for all 22 commits of one
  // small repository, and was nearly as accurate as the best models on sixteen harder commits, though its messages
  // sometimes leave out a change a reader would want to know about. It has not yet been run across a larger history.
  "gpt-5.6-luna-none",
  // Not recommended. It was among the most accurate models in the September 2026 comparison, but on a fifth to a
  // third of the commits in two repositories, mostly small ones, it wrote only a summary line with no explanation,
  // so the message failed validation. Requiring two extra lines in the schema made it pad with empty or junk lines.
  "gpt-6-luna-none",
]

// Weighted from the last forty commits in jet: the diff DiffDash posts runs to around ten times
// the commit message it gets back, once the footer this program adds itself is discounted
function diffdash_llm_loaded_cents(detail: LlmModelDetail): number {
  return llm_list_loaded_cents({detail, output_per_input: 1 / 10})
}

export const DIFFDASH_LLM_LOADED: LlmListLoaded = {heading: "DIFFDASH", cents: diffdash_llm_loaded_cents}

export const diffdash_llm_model_details = llm_model_get_details({llm_model_names: model_name_options})
export const diffdash_llm_model_choices = llm_model_get_choices({llm_model_details: diffdash_llm_model_details})
export function diffdash_llm_model_default_get(files_value: ToolConfigValue | undefined): ToolConfigDefault {
  return tool_config_default_get({files_value, env_key: "DIFFDASH_LLM_MODEL", built_in: model_name_default})
}
