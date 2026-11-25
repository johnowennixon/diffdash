import {abort_with_error} from "./lib_abort.js"
import {COMMA, SPACE} from "./lib_char_punctuation.js"
import {env_get} from "./lib_env.js"
import {llm_access_available, llm_access_get} from "./lib_llm_access.js"
import type {LlmApiCode} from "./lib_llm_api.js"
import type {LlmModelDetail, LlmModelRoute} from "./lib_llm_model.js"
import {llm_model_find_detail, llm_model_get_choices} from "./lib_llm_model.js"
import {parse_int_or_undefined} from "./lib_parse_number.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

export type LlmConfig = {
  llm_model_name: string
  llm_model_detail: LlmModelDetail
  llm_model_code: string
  llm_api_code: LlmApiCode
  llm_api_key: string
  provider_options: LlmModelRoute["provider_options"]
  effective_context_window_input: number
}

export function llm_config_get({
  llm_model_details,
  llm_model_name,
}: {
  llm_model_details: Array<LlmModelDetail>
  llm_model_name: string
}): LlmConfig {
  const llm_model_detail = llm_model_find_detail({llm_model_details, llm_model_name})

  const access = llm_access_get({llm_model_details, llm_model_name})

  const {llm_model_code, llm_api_code, llm_api_key, provider_options} = access

  let effective_context_window_input = llm_model_detail.context_window_input

  const env_context_window_input = parse_int_or_undefined(env_get("LLM_CONFIG_CONTEXT_WINDOW_INPUT"))
  if (env_context_window_input !== undefined) {
    effective_context_window_input = Math.min(effective_context_window_input, env_context_window_input)
  }

  return {
    llm_model_name,
    llm_model_detail,
    llm_model_code,
    llm_api_code,
    llm_api_key,
    provider_options,
    effective_context_window_input,
  }
}

export function llm_config_get_all({
  llm_model_details,
  llm_include,
  llm_excludes,
}: {
  llm_model_details: Array<LlmModelDetail>
  llm_include?: string
  llm_excludes?: Array<string>
}): Array<LlmConfig> {
  // The excludes were once one comma-separated value, and that form would now silently exclude nothing
  const commas = (llm_excludes ?? []).filter((llm_exclude) => llm_exclude.includes(COMMA))
  if (commas.length > 0) {
    const quoted = commas.map((llm_exclude) => qss(llm_exclude)).join(COMMA + SPACE)
    abort_with_error(`Models to exclude must be separated by spaces, not commas: ${quoted}`)
  }

  const choices = llm_model_get_choices({llm_model_details})

  const available = choices.filter((llm_model_name) =>
    llm_access_available({llm_model_details, llm_model_name, llm_include, llm_excludes}),
  )

  return available.map((llm_model_name) => llm_config_get({llm_model_details, llm_model_name}))
}
