import type {AnthropicProviderOptions} from "@ai-sdk/anthropic"
import type {GoogleGenerativeAIProviderOptions} from "@ai-sdk/google"
import type {OpenAIResponsesProviderOptions} from "@ai-sdk/openai"
import type {OpenRouterChatSettings} from "@openrouter/ai-sdk-provider/internal"

import {abort_with_error} from "./lib_abort.js"
import type {LlmApiCode} from "./lib_llm_api.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

type JSONValue = null | string | number | boolean | JSONObject | JSONArray
type JSONArray = Array<JSONValue>
type JSONObject = {
  [key: string]: JSONValue
}

type ProviderOptions = Record<string, Record<string, JSONValue>>

export function llm_model_provider_options_anthropic({thinking}: {thinking: boolean}): ProviderOptions | undefined {
  return thinking
    ? {
        anthropic: {
          thinking: {
            type: "enabled",
            budgetTokens: 1024,
          },
        } satisfies AnthropicProviderOptions,
      }
    : undefined
}

export function llm_model_provider_options_anthropic_effort({
  effort,
}: {
  effort: "none" | "low" | "medium" | "high"
}): ProviderOptions {
  if (effort === "none") {
    return {
      anthropic: {
        thinking: {type: "disabled"},
      } satisfies AnthropicProviderOptions,
    }
  }

  return {
    anthropic: {
      effort,
      thinking: {type: "adaptive"},
    } satisfies AnthropicProviderOptions,
  }
}

export function llm_model_provider_options_google({
  thinking_level,
}: {
  thinking_level: "high" | "low"
}): ProviderOptions | undefined {
  return {
    google: {
      thinkingConfig: {
        thinkingLevel: thinking_level,
      },
    } satisfies GoogleGenerativeAIProviderOptions,
  }
}

export function llm_model_provider_options_openai({
  reasoning_effort,
}: {
  reasoning_effort: "none" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max"
}): ProviderOptions {
  return {
    openai: {
      reasoningEffort: reasoning_effort,
    } satisfies OpenAIResponsesProviderOptions,
  }
}

export function llm_model_provider_options_openrouter({
  only,
  reasoning_effort,
  thinking,
}: {
  only?: string
  reasoning_effort?: "none" | "minimal" | "low" | "medium" | "high" | "xhigh"
  thinking?: boolean
}): ProviderOptions | undefined {
  if (reasoning_effort !== undefined) {
    if (only === undefined) {
      return {
        openrouter: {
          reasoning: {effort: reasoning_effort},
        } satisfies OpenRouterChatSettings,
      }
    }

    return {
      openrouter: {
        provider: {only: [only]},
        reasoning: {effort: reasoning_effort},
      } satisfies OpenRouterChatSettings,
    }
  }
  if (only !== undefined && thinking !== undefined) {
    return {
      openrouter: {
        provider: {
          only: [only],
        },
        thinking,
      },
    }
  }

  if (thinking !== undefined) {
    return {
      openrouter: {
        thinking,
      },
    }
  }

  if (only !== undefined) {
    return {
      openrouter: {
        provider: {
          only: [only],
        },
      } satisfies OpenRouterChatSettings,
    }
  }

  return undefined
}

export type LlmModelDetail = {
  llm_model_name: string
  llm_model_code: string
  llm_api_code: LlmApiCode
  context_window: number
  max_output_tokens: number
  cents_input: number
  cents_output: number
  chars_per_token?: number
  default_reasoning: boolean
  has_structured_json: boolean
  recommended_temperature: number | undefined
  provider_options: ProviderOptions | undefined
}

export const LLM_MODEL_DETAILS = [
  {
    llm_model_name: "claude-fable-5-high",
    llm_model_code: "claude-fable-5",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 1000,
    cents_output: 5000,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "high"}),
  },
  {
    llm_model_name: "claude-fable-5-low",
    llm_model_code: "claude-fable-5",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 1000,
    cents_output: 5000,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "low"}),
  },
  {
    llm_model_name: "claude-fable-5-none",
    llm_model_code: "claude-fable-5",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 1000,
    cents_output: 5000,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "none"}),
  },
  {
    llm_model_name: "claude-haiku-4.5",
    llm_model_code: "claude-haiku-4-5",
    llm_api_code: "anthropic",
    context_window: 200_000,
    max_output_tokens: 64_000,
    cents_input: 100,
    cents_output: 500,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic({thinking: false}),
  },
  {
    llm_model_name: "claude-opus-4.7-nonthinking",
    llm_model_code: "claude-opus-4-7",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 500,
    cents_output: 2500,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic({thinking: false}),
  },
  {
    llm_model_name: "claude-opus-4.7-thinking",
    llm_model_code: "claude-opus-4-7",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000 - 1024,
    cents_input: 500,
    cents_output: 2500,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic({thinking: true}),
  },
  {
    llm_model_name: "claude-opus-4.8-nonthinking",
    llm_model_code: "claude-opus-4-8",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 500,
    cents_output: 2500,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic({thinking: false}),
  },
  {
    llm_model_name: "claude-opus-4.8-thinking",
    llm_model_code: "claude-opus-4-8",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000 - 1024,
    cents_input: 500,
    cents_output: 2500,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic({thinking: true}),
  },
  {
    llm_model_name: "claude-opus-5-nonthinking",
    llm_model_code: "claude-opus-5",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 500,
    cents_output: 2500,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic({thinking: false}),
  },
  {
    llm_model_name: "claude-opus-5-thinking",
    llm_model_code: "claude-opus-5",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000 - 1024,
    cents_input: 500,
    cents_output: 2500,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic({thinking: true}),
  },
  {
    llm_model_name: "claude-sonnet-4.6-nonthinking",
    llm_model_code: "claude-sonnet-4-6",
    llm_api_code: "anthropic",
    context_window: 200_000, // 1_000_000 available with context-1m beta header
    max_output_tokens: 64_000,
    cents_input: 300, // for input tokens <= 200K
    cents_output: 1500, // for input tokens <= 200K
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic({thinking: false}),
  },
  {
    llm_model_name: "claude-sonnet-4.6-thinking",
    llm_model_code: "claude-sonnet-4-6",
    llm_api_code: "anthropic",
    context_window: 200_000, // 1_000_000 available with context-1m beta header
    max_output_tokens: 62_976, // = 64000 - 1024 used for reasoning
    cents_input: 300, // for input tokens <= 200K
    cents_output: 1500, // for input tokens <= 200K
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic({thinking: true}),
  },
  {
    llm_model_name: "claude-sonnet-5-high",
    llm_model_code: "claude-sonnet-5",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 300,
    cents_output: 1500,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "high"}),
  },
  {
    llm_model_name: "claude-sonnet-5-low",
    llm_model_code: "claude-sonnet-5",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 300,
    cents_output: 1500,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "low"}),
  },
  {
    llm_model_name: "claude-sonnet-5-none",
    llm_model_code: "claude-sonnet-5",
    llm_api_code: "anthropic",
    context_window: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 300,
    cents_output: 1500,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "none"}),
  },
  {
    // DeepSeek bills peak/off-peak (peak 01:00-04:00 and 06:00-10:00 UTC, double these rates).
    // These are the off-peak rates, which cover the UK working day.
    llm_model_name: "deepseek-v4-flash",
    llm_model_code: "deepseek-v4-flash",
    llm_api_code: "deepseek",
    context_window: 1_000_000,
    max_output_tokens: 384_000,
    cents_input: 22,
    cents_output: 66,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    // DeepSeek bills peak/off-peak (peak 01:00-04:00 and 06:00-10:00 UTC, double these rates).
    // These are the off-peak rates, which cover the UK working day.
    llm_model_name: "deepseek-v4-pro",
    llm_model_code: "deepseek-v4-pro",
    llm_api_code: "deepseek",
    context_window: 1_000_000,
    max_output_tokens: 384_000,
    cents_input: 66,
    cents_output: 198,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gemini-3.5-flash-lite",
    llm_model_code: "gemini-3.5-flash-lite",
    llm_api_code: "google",
    context_window: 1_048_576,
    max_output_tokens: 65_536,
    cents_input: 30,
    cents_output: 250,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    // Introductory pricing until 2026-12-31; standard pricing is 150/750 from 2027-01-01
    llm_model_name: "gemini-3.7-flash",
    llm_model_code: "gemini-3.7-flash",
    llm_api_code: "google",
    context_window: 1_048_576,
    max_output_tokens: 65_536,
    cents_input: 75,
    cents_output: 375,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gemma-4-26b-a4b@deepinfra",
    llm_model_code: "google/gemma-4-26b-a4b-it",
    llm_api_code: "openrouter",
    context_window: 262_144,
    max_output_tokens: 131_072,
    cents_input: 8,
    cents_output: 35,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "deepinfra"}),
  },
  {
    llm_model_name: "gemma-4-31b@deepinfra",
    llm_model_code: "google/gemma-4-31b-it",
    llm_api_code: "openrouter",
    context_window: 262_144,
    max_output_tokens: 131_072,
    cents_input: 13,
    cents_output: 38,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "deepinfra"}),
  },
  {
    llm_model_name: "glm-5@z-ai",
    llm_model_code: "z-ai/glm-5",
    llm_api_code: "openrouter",
    context_window: 202_752,
    max_output_tokens: 131_072,
    cents_input: 100,
    cents_output: 320,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "z-ai"}),
  },
  {
    llm_model_name: "glm-5.1@z-ai",
    llm_model_code: "z-ai/glm-5.1",
    llm_api_code: "openrouter",
    context_window: 202_752,
    max_output_tokens: 131_072,
    cents_input: 140,
    cents_output: 440,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "z-ai"}),
  },
  {
    llm_model_name: "glm-5.2@z-ai",
    llm_model_code: "z-ai/glm-5.2",
    llm_api_code: "openrouter",
    context_window: 1_048_576,
    max_output_tokens: 131_072,
    cents_input: 140,
    cents_output: 440,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "z-ai"}),
  },
  {
    llm_model_name: "glm-5.3@z-ai",
    llm_model_code: "z-ai/glm-5.3",
    llm_api_code: "openrouter",
    context_window: 1_048_576,
    max_output_tokens: 131_072,
    cents_input: 140,
    cents_output: 440,
    // Reasoning is always on and can not be disabled; the effort levels are ‘low’, ‘high’
    // and ‘max’, and this entry leaves the provider to apply its own default
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "z-ai"}),
  },
  {
    llm_model_name: "glm-5.3-flash@z-ai",
    llm_model_code: "z-ai/glm-5.3-flash",
    llm_api_code: "openrouter",
    context_window: 1_048_576,
    max_output_tokens: 131_072,
    cents_input: 15,
    cents_output: 50,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "z-ai"}),
  },
  {
    llm_model_name: "gpt-4.1",
    llm_model_code: "gpt-4.1",
    llm_api_code: "openai",
    context_window: 1_047_576,
    max_output_tokens: 32_768,
    cents_input: 200,
    cents_output: 800,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: 0.6,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-4.1-mini",
    llm_model_code: "gpt-4.1-mini",
    llm_api_code: "openai",
    context_window: 1_047_576,
    max_output_tokens: 32_768,
    cents_input: 40,
    cents_output: 160,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: 0.6,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-4.1-mini@openai",
    llm_model_code: "openai/gpt-4.1-mini",
    llm_api_code: "openrouter",
    context_window: 1_047_576,
    max_output_tokens: 32_768,
    cents_input: 40,
    cents_output: 160,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: 0.6,
    provider_options: llm_model_provider_options_openrouter({only: "openai"}),
  },
  {
    llm_model_name: "gpt-4.1-nano",
    llm_model_code: "gpt-4.1-nano",
    llm_api_code: "openai",
    context_window: 1_047_576,
    max_output_tokens: 32_768,
    cents_input: 10,
    cents_output: 40,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: 0.6,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5",
    llm_model_code: "gpt-5",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 125,
    cents_output: 1000,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5-minimal",
    llm_model_code: "gpt-5",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 125,
    cents_output: 1000,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "minimal"}),
  },
  {
    llm_model_name: "gpt-5-mini",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5-mini-high",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-5-mini-low",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-5-mini-medium",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-5-mini-minimal",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "minimal"}),
  },
  {
    llm_model_name: "gpt-5-nano",
    llm_model_code: "gpt-5-nano",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 5,
    cents_output: 40,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5-nano-minimal",
    llm_model_code: "gpt-5-nano",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 5,
    cents_output: 40,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "minimal"}),
  },
  {
    llm_model_name: "gpt-5.4",
    llm_model_code: "gpt-5.4",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 250, // for input tokens <= 272K; 500 above
    cents_output: 1500, // for input tokens <= 272K; 2250 above
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5.4-minimal",
    llm_model_code: "gpt-5.4",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 250, // for input tokens <= 272K; 500 above
    cents_output: 1500, // for input tokens <= 272K; 2250 above
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "minimal"}),
  },
  {
    llm_model_name: "gpt-5.4-mini",
    llm_model_code: "gpt-5.4-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 75,
    cents_output: 450,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5.4-mini-high",
    llm_model_code: "gpt-5.4-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 75,
    cents_output: 450,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-5.4-mini-low",
    llm_model_code: "gpt-5.4-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 75,
    cents_output: 450,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-5.4-mini-medium",
    llm_model_code: "gpt-5.4-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 75,
    cents_output: 450,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-5.4-mini-minimal",
    llm_model_code: "gpt-5.4-mini",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 75,
    cents_output: 450,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "minimal"}),
  },
  {
    llm_model_name: "gpt-5.4-nano",
    llm_model_code: "gpt-5.4-nano",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 125,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5.4-nano-minimal",
    llm_model_code: "gpt-5.4-nano",
    llm_api_code: "openai",
    context_window: 400_000,
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 125,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "minimal"}),
  },
  {
    llm_model_name: "gpt-5.5",
    llm_model_code: "gpt-5.5",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 500, // for input tokens <= 272K; 1000 above
    cents_output: 3000, // for input tokens <= 272K; 4500 above
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5.5-none",
    llm_model_code: "gpt-5.5",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 500, // for input tokens <= 272K; 1000 above
    cents_output: 3000, // for input tokens <= 272K; 4500 above
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "none"}),
  },
  {
    llm_model_name: "gpt-5.6-luna-medium",
    llm_model_code: "gpt-5.6-luna",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 120,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-5.6-luna-low",
    llm_model_code: "gpt-5.6-luna",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 120,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-5.6-luna-max",
    llm_model_code: "gpt-5.6-luna",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 120,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    llm_model_name: "gpt-5.6-luna-none",
    llm_model_code: "gpt-5.6-luna",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 120,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "none"}),
  },
  {
    llm_model_name: "gpt-5.6-sol-medium",
    llm_model_code: "gpt-5.6-sol",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 500,
    cents_output: 3000,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-5.6-sol-low",
    llm_model_code: "gpt-5.6-sol",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 500,
    cents_output: 3000,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-5.6-sol-max",
    llm_model_code: "gpt-5.6-sol",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 500,
    cents_output: 3000,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    llm_model_name: "gpt-5.6-sol-none",
    llm_model_code: "gpt-5.6-sol",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 500,
    cents_output: 3000,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "none"}),
  },
  {
    llm_model_name: "gpt-5.6-terra-medium",
    llm_model_code: "gpt-5.6-terra",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1200,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-5.6-terra-low",
    llm_model_code: "gpt-5.6-terra",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1200,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-5.6-terra-max",
    llm_model_code: "gpt-5.6-terra",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1200,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    llm_model_name: "gpt-5.6-terra-none",
    llm_model_code: "gpt-5.6-terra",
    llm_api_code: "openai",
    context_window: 1_048_576, // intentionally lower than the published rounded figure
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1200,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "none"}),
  },
  {
    llm_model_name: "gpt-oss-120b@cerebras",
    llm_model_code: "openai/gpt-oss-120b",
    llm_api_code: "openrouter",
    context_window: 131_072,
    max_output_tokens: 40_960,
    cents_input: 35,
    cents_output: 75,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "cerebras"}),
  },
  {
    llm_model_name: "gpt-oss-120b@groq",
    llm_model_code: "openai/gpt-oss-120b",
    llm_api_code: "openrouter",
    context_window: 131_072,
    max_output_tokens: 65_536,
    cents_input: 15,
    cents_output: 60,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "groq"}),
  },
  {
    llm_model_name: "grok-4.3",
    llm_model_code: "x-ai/grok-4.3",
    llm_api_code: "openrouter",
    context_window: 1_000_000,
    max_output_tokens: 256_000,
    cents_input: 125,
    cents_output: 250,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "grok-4.5-high",
    llm_model_code: "x-ai/grok-4.5",
    llm_api_code: "openrouter",
    context_window: 500_000,
    max_output_tokens: 256_000,
    cents_input: 200,
    cents_output: 600,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "grok-4.5-low",
    llm_model_code: "x-ai/grok-4.5",
    llm_api_code: "openrouter",
    context_window: 500_000,
    max_output_tokens: 256_000,
    cents_input: 200,
    cents_output: 600,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "grok-4.5-medium",
    llm_model_code: "x-ai/grok-4.5",
    llm_api_code: "openrouter",
    context_window: 500_000,
    max_output_tokens: 256_000,
    cents_input: 200,
    cents_output: 600,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "grok-4.5-none",
    llm_model_code: "x-ai/grok-4.5",
    llm_api_code: "openrouter",
    context_window: 500_000,
    max_output_tokens: 256_000,
    cents_input: 200,
    cents_output: 600,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "none"}),
  },
  {
    llm_model_name: "grok-4.6-high",
    llm_model_code: "x-ai/grok-4.6",
    llm_api_code: "openrouter",
    context_window: 500_000,
    max_output_tokens: 256_000,
    cents_input: 200, // for input tokens < 200K; 400 above
    cents_output: 600, // for input tokens < 200K; 1200 above
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "grok-4.6-low",
    llm_model_code: "x-ai/grok-4.6",
    llm_api_code: "openrouter",
    context_window: 500_000,
    max_output_tokens: 256_000,
    cents_input: 200, // for input tokens < 200K; 400 above
    cents_output: 600, // for input tokens < 200K; 1200 above
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "grok-4.6-medium",
    llm_model_code: "x-ai/grok-4.6",
    llm_api_code: "openrouter",
    context_window: 500_000,
    max_output_tokens: 256_000,
    cents_input: 200, // for input tokens < 200K; 400 above
    cents_output: 600, // for input tokens < 200K; 1200 above
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "grok-4.6-xhigh",
    llm_model_code: "x-ai/grok-4.6",
    llm_api_code: "openrouter",
    context_window: 500_000,
    max_output_tokens: 256_000,
    cents_input: 200, // for input tokens < 200K; 400 above
    cents_output: 600, // for input tokens < 200K; 1200 above
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "xhigh"}),
  },
  {
    // OpenRouter describes a no-think default with ‘low’ and ‘high’ modes on top, but a plain
    // call returns reasoning tokens, so this is marked as reasoning by default. The endpoint
    // does not accept ‘tools’, so this entry can not serve tool-calling work such as DocBot
    llm_model_name: "hy3@tencent",
    llm_model_code: "tencent/hy3",
    llm_api_code: "openrouter",
    context_window: 262_144,
    max_output_tokens: 131_072,
    cents_input: 13,
    cents_output: 52,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "tencent"}),
  },
  {
    llm_model_name: "kimi-k2.6@moonshot",
    llm_model_code: "moonshotai/kimi-k2.6",
    llm_api_code: "openrouter",
    context_window: 262_144,
    max_output_tokens: 131_072,
    cents_input: 95,
    cents_output: 400,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "moonshotai"}),
  },
  {
    llm_model_name: "kimi-k2.6-nonthinking@moonshot",
    llm_model_code: "moonshotai/kimi-k2.6",
    llm_api_code: "openrouter",
    context_window: 262_144,
    max_output_tokens: 131_072,
    cents_input: 95,
    cents_output: 400,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "moonshotai", thinking: false}),
  },
  {
    llm_model_name: "kimi-k2.7-code@moonshot",
    llm_model_code: "moonshotai/kimi-k2.7-code",
    llm_api_code: "openrouter",
    context_window: 262_144,
    max_output_tokens: 131_072,
    cents_input: 95,
    cents_output: 400,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "moonshotai"}),
  },
  {
    llm_model_name: "kimi-k2.7-code-nonthinking@moonshot",
    llm_model_code: "moonshotai/kimi-k2.7-code",
    llm_api_code: "openrouter",
    context_window: 262_144,
    max_output_tokens: 131_072,
    cents_input: 95,
    cents_output: 400,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "moonshotai", thinking: false}),
  },
  {
    llm_model_name: "kimi-k3@moonshot",
    llm_model_code: "moonshotai/kimi-k3",
    llm_api_code: "openrouter",
    context_window: 1_048_576,
    max_output_tokens: 131_072,
    cents_input: 95,
    cents_output: 400,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "moonshotai"}),
  },
  {
    llm_model_name: "llama-4-maverick@google-vertex",
    llm_model_code: "meta-llama/llama-4-maverick",
    llm_api_code: "openrouter",
    context_window: 524_288,
    max_output_tokens: 8192,
    cents_input: 35,
    cents_output: 115,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "google-vertex"}),
  },
  {
    llm_model_name: "llama-4-scout@groq",
    llm_model_code: "meta-llama/llama-4-scout",
    llm_api_code: "openrouter",
    context_window: 131_072,
    max_output_tokens: 8192,
    cents_input: 11,
    cents_output: 34,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "groq"}),
  },
  {
    llm_model_name: "mercury-2",
    llm_model_code: "inception/mercury-2",
    llm_api_code: "openrouter",
    context_window: 128_000,
    max_output_tokens: 50_000,
    cents_input: 25,
    cents_output: 75,
    default_reasoning: false,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "mimo-v2.5",
    llm_model_code: "xiaomi/mimo-v2.5",
    llm_api_code: "openrouter",
    context_window: 262_144,
    max_output_tokens: 65_536,
    cents_input: 40,
    cents_output: 200,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "xiaomi"}),
  },
  {
    llm_model_name: "mimo-v2.5-pro",
    llm_model_code: "xiaomi/mimo-v2.5-pro",
    llm_api_code: "openrouter",
    context_window: 1_048_576,
    max_output_tokens: 131_072,
    cents_input: 100,
    cents_output: 300,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "xiaomi"}),
  },
  {
    llm_model_name: "minimax-m2.7",
    llm_model_code: "minimax/minimax-m2.7",
    llm_api_code: "openrouter",
    context_window: 200_000,
    max_output_tokens: 128_000,
    cents_input: 30,
    cents_output: 120,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "minimax"}),
  },
  {
    llm_model_name: "minimax-m3",
    llm_model_code: "minimax/minimax-m3",
    llm_api_code: "openrouter",
    context_window: 1_000_000,
    max_output_tokens: 512_000,
    cents_input: 60,
    cents_output: 240,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "minimax"}),
  },
  {
    // The contributor tier of Muse Spark 1.2, priced far below the standard tier in exchange
    // for Meta training future models on the prompts and completions sent to it. Keep that
    // in mind before pointing anything carrying real content at this entry.
    llm_model_name: "muse-spark-1.2-contributor",
    llm_model_code: "meta/muse-spark-1.2-contributor",
    llm_api_code: "openrouter",
    context_window: 1_048_576,
    max_output_tokens: 131_072,
    cents_input: 10,
    cents_output: 20,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "meta"}),
  },
  {
    llm_model_name: "qwen3.7-max@alibaba",
    llm_model_code: "qwen/qwen3.7-max",
    llm_api_code: "openrouter",
    context_window: 1_000_000,
    max_output_tokens: 65_536,
    cents_input: 250,
    cents_output: 750,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "alibaba"}),
  },
  {
    llm_model_name: "qwen3.7-plus@alibaba",
    llm_model_code: "qwen/qwen3.7-plus",
    llm_api_code: "openrouter",
    context_window: 1_000_000,
    max_output_tokens: 65_536,
    cents_input: 40, // for input tokens <= 256K; 120 above
    cents_output: 160, // for input tokens <= 256K; 480 above
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "alibaba"}),
  },
  {
    llm_model_name: "qwen3.8-2.4t-a95b@deepinfra",
    llm_model_code: "qwen/qwen3.8-2.4t-a95b",
    llm_api_code: "openrouter",
    context_window: 262_144,
    max_output_tokens: 131_072,
    cents_input: 200,
    cents_output: 600,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "deepinfra"}),
  },
  {
    llm_model_name: "qwen3.8-flash@alibaba",
    llm_model_code: "qwen/qwen3.8-flash",
    llm_api_code: "openrouter",
    context_window: 1_000_000,
    max_output_tokens: 131_072,
    cents_input: 15,
    cents_output: 47,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "alibaba"}),
  },
  {
    llm_model_name: "qwen3.8-max@alibaba",
    llm_model_code: "qwen/qwen3.8-max",
    llm_api_code: "openrouter",
    context_window: 1_000_000,
    max_output_tokens: 131_072,
    cents_input: 200,
    cents_output: 600,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "alibaba"}),
  },
] as const satisfies Array<LlmModelDetail>

export type LlmModelName = (typeof LLM_MODEL_DETAILS)[number]["llm_model_name"]

export function llm_model_get_details({
  llm_model_names,
}: {
  llm_model_names: Array<LlmModelName>
}): Array<LlmModelDetail> {
  return LLM_MODEL_DETAILS.filter((detail) => llm_model_names.includes(detail.llm_model_name))
}

export function llm_model_get_choices({llm_model_details}: {llm_model_details: Array<LlmModelDetail>}): Array<string> {
  return llm_model_details.map((model) => model.llm_model_name)
}

export function llm_model_find_detail({
  llm_model_details,
  llm_model_name,
}: {
  llm_model_details: Array<LlmModelDetail>
  llm_model_name: string
}): LlmModelDetail {
  for (const detail of llm_model_details) {
    if (detail.llm_model_name === llm_model_name) {
      return detail
    }
  }

  abort_with_error(`Unknown model: ${qss(llm_model_name)}`)
}
