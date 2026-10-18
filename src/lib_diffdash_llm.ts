import type {LlmListLoaded} from "./lib_llm_list.js"
import {llm_list_loaded_cents} from "./lib_llm_list.js"
import type {LlmModelDetail, LlmModelName} from "./lib_llm_model.js"
import {llm_model_get_choices, llm_model_get_details} from "./lib_llm_model.js"
import type {ToolConfigDefault, ToolConfigValue} from "./lib_tool_config.js"
import {tool_config_default_get} from "./lib_tool_config.js"

// The verdicts below come from regenerating the 432 commits of one repository with each model in October 2026
const model_name_default: LlmModelName = "gpt-6-luna-none"
const model_name_options: Array<LlmModelName> = [
  "claude-haiku-5.5-none", // reliable, detailed and second on accuracy, but wordy, and says what did not change
  // DeepSeek’s verdict was given to the September release of V4.1 Flash, before the 1017 snapshot replaced it
  "deepseek-v4.1-flash-1017", // the most accurate, and the best at spotting real mistakes, but slower as it reasons
  "gemini-3.5-flash-lite", // reliable, the fastest and keeps to the rules, but thin, and dearer than most
  "gpt-4.1-mini", // reliable, but its messages were judged the worst, padded with generic benefits
  "gpt-5-mini-minimal", // mid-priced and wordy, with more false claims than most
  "gpt-5.6-luna-none", // accurate and the most disciplined in style, but terse and twice the price of GPT-6 Luna
  "gpt-6-luna-none", // the default: the cheapest, never failed in plain text, and among the most accurate, if terse
]

// Weighted from forty recent commits: the diff DiffDash posts runs to around ten times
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
