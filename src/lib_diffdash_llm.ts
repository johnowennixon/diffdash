import {env_get_substitute} from "./lib_env.js"
import type {LlmModelName} from "./lib_llm_model.js"
import {llm_model_get_choices, llm_model_get_details} from "./lib_llm_model.js"

const model_name_default: LlmModelName = "gpt-4.1-mini"
const model_name_options: Array<LlmModelName> = [
  "claude-haiku-4.5", // fallback
  "deepseek-v4-flash",
  "deepseek-v4-pro",
  "gemini-3.5-flash-lite",
  "gemini-3.7-flash",
  "glm-5.3-flash@z-ai",
  "gpt-4.1-mini", // the best
  "gpt-4.1-mini@openai", // the best, via OpenRouter
  "gpt-5-mini-minimal", // fallback
  "gpt-5.6-luna-none",
  "qwen3.8-flash@alibaba",
]

export const diffdash_llm_model_details = llm_model_get_details({llm_model_names: model_name_options})
export const diffdash_llm_model_choices = llm_model_get_choices({llm_model_details: diffdash_llm_model_details})
export const diffdash_llm_model_default = env_get_substitute("DIFFDASH_LLM_MODEL", model_name_default)
