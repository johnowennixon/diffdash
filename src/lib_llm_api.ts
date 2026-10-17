import {createAnthropic} from "@ai-sdk/anthropic"
import {createDeepSeek} from "@ai-sdk/deepseek"
import {createGoogleGenerativeAI} from "@ai-sdk/google"
import {createOpenAI} from "@ai-sdk/openai"
import {createOpenRouter} from "@openrouter/ai-sdk-provider"
import type {LanguageModel} from "ai"

import {abort_with_error} from "./lib_abort.js"
import {EMPTY} from "./lib_char_empty.js"
import {credentials_get} from "./lib_credentials.js"

// Disable AI SDK warning logs temporarily
globalThis.AI_SDK_LOG_WARNINGS = false

export type LlmApiCode = "anthropic" | "deepseek" | "google" | "openai" | "openrouter"

export function llm_api_get_api_key_env(llm_api_code: LlmApiCode): string {
  switch (llm_api_code) {
    case "anthropic":
      return "ANTHROPIC_API_KEY"
    case "deepseek":
      return "DEEPSEEK_API_KEY"
    case "google":
      return "GEMINI_API_KEY"
    case "openai":
      return "OPENAI_API_KEY"
    case "openrouter":
      return "OPENROUTER_API_KEY"
    default:
      abort_with_error("Unknown LLM API")
  }
}

// How many requests a program may have in flight at once with each provider. These are starting values rather than
// measured limits: a request takes a few seconds, so each one in flight adds roughly 15 requests a minute, and
// a request refused for its rate is retried by the AI SDK with a backoff. DeepSeek sets no rate limit.
export function llm_api_get_concurrency(llm_api_code: LlmApiCode): number {
  switch (llm_api_code) {
    case "anthropic":
      return 4
    case "deepseek":
      return 16
    case "google":
      return 8
    case "openai":
      return 8
    case "openrouter":
      return 8
    default:
      abort_with_error("Unknown LLM API")
  }
}

export function llm_api_get_api_key(llm_api_code: LlmApiCode): string | null {
  const env = llm_api_get_api_key_env(llm_api_code)

  // The environment is consulted first, so a user of the published tools who sets the
  // conventional variable is served exactly as before; the store is only reached here.
  const api_key = credentials_get(env)

  // A key that is set but empty counts as missing, matching the availability check in lib_llm_access
  return api_key === EMPTY ? null : api_key
}

export function llm_api_get_ai_sdk_language_model({
  llm_model_code,
  llm_api_code,
  llm_api_key,
}: {
  llm_model_code: string
  llm_api_code: LlmApiCode
  llm_api_key: string
}): LanguageModel {
  switch (llm_api_code) {
    case "anthropic":
      return createAnthropic({apiKey: llm_api_key})(llm_model_code)
    case "deepseek":
      return createDeepSeek({apiKey: llm_api_key})(llm_model_code)
    case "google":
      return createGoogleGenerativeAI({apiKey: llm_api_key})(llm_model_code)
    case "openai":
      return createOpenAI({apiKey: llm_api_key})(llm_model_code)
    case "openrouter": {
      return createOpenRouter({apiKey: llm_api_key})(llm_model_code)
    }
    default:
      abort_with_error("Unknown LLM API")
  }
}
