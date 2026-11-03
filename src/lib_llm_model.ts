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

// Some providers charge more for the whole of a request whose input passes a size breakpoint.
// The input counts every input token, cache reads and writes included, and the rates here then
// replace the standard ones for that request, output included. The higher rates apply once the
// input exceeds ‘input_tokens’, so a provider that charges them from a size onwards rather than
// above it is recorded one token lower
export type LlmModelPriceBreakpoint = {
  input_tokens: number
  cents_input: number
  cents_output: number
  cents_cache_read: number
  cents_cache_write: number | undefined
}

export type LlmModelDetail = {
  llm_model_name: string
  llm_model_code: string
  llm_api_code: LlmApiCode
  context_window_input: number
  max_output_tokens: number
  cents_input: number
  cents_output: number
  // Prompt-cache prices in cents per million: a read is what a cached prefix costs in place of
  // the input price, a write is what storing it costs. Every provider publishes a read price;
  // the write is undefined where the provider charges nothing beyond the input price to store,
  // and the coding price then uses the input price in its place
  cents_cache_read: number
  cents_cache_write: number | undefined
  price_breakpoint: LlmModelPriceBreakpoint | undefined
  // The Artificial Analysis Intelligence Index, one field per index version, because scores are
  // only comparable within one version. Each is undefined for a model Artificial Analysis has
  // not evaluated on that version, which includes the models it has since deprecated
  aaii_4_3_2: number | undefined
  aaii_5_0: number | undefined
  chars_per_token?: number
  default_reasoning: boolean
  has_structured_json: boolean
  recommended_temperature: number | undefined
  provider_options: ProviderOptions | undefined
}

// The context and output figures below are deliberately rounded down from the numbers providers
// publish, to metric values: 1,048,576 is recorded as 1,000,000 and 131,072 as 128,000. That
// under-states every window, which is the safe direction, because a figure that is too small
// only makes this side more conservative while one that is too large invites a request the
// provider rejects. So do not ‘correct’ a value here upwards to match a published number, and
// treat any source claiming a larger window as a reason to leave the entry alone rather than
// raise it. Where two sources disagree, the lower of the two figures wins.
//
// Prices are the standing rate of the provider each entry actually pins, not the model’s
// headline or its cheapest provider, since those differ and only the pinned one gets billed.
// A promotion running for months is effectively the price and is recorded as such, but one
// expiring within days is not, because the entry would silently double in cost when it lapses.
// OpenRouter’s endpoints API reports this directly: ‘/api/v1/models/<code>/endpoints’ gives a
// per-provider ‘pricing.discount’, and that is the check to run when a figure looks wrong.
export const LLM_MODEL_DETAILS = [
  {
    // Fable 5.1 can not have thinking turned off at all (an explicit ‘disabled’ is a 400), so
    // unlike Sonnet 5 there is no ‘none’ variant to offer; effort is the one lever. The cache
    // write is the one-hour rate, twice the input price
    llm_model_name: "claude-fable-5.1-high",
    llm_model_code: "claude-fable-5-1",
    llm_api_code: "anthropic",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 1000,
    cents_output: 5000,
    cents_cache_read: 25,
    cents_cache_write: 2000,
    price_breakpoint: undefined,
    aaii_4_3_2: 53,
    aaii_5_0: 49,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "high"}),
  },
  {
    llm_model_name: "claude-fable-5.1-low",
    llm_model_code: "claude-fable-5-1",
    llm_api_code: "anthropic",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 1000,
    cents_output: 5000,
    cents_cache_read: 25,
    cents_cache_write: 2000,
    price_breakpoint: undefined,
    aaii_4_3_2: 53,
    aaii_5_0: 49,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "low"}),
  },
  {
    // Haiku 5.5 is the one Anthropic model priced by prompt length: a prompt over 100,000 tokens
    // pays five times as much for everything, output included.
    // Its tokenizer is denser than the 3.6 default assumes. A run rewriting the messages of all 297 commits of
    // a repository in October 2026 billed 998,892 tokens for 2,358,160 characters, 2.36 to 1, and
    // Anthropic’s token counter put a lock file at 1.44, below what the prompt truncation’s halving
    // allows for at 3.6. So the figure here is the measured average rounded down
    llm_model_name: "claude-haiku-5.5-high",
    llm_model_code: "claude-haiku-5-5",
    llm_api_code: "anthropic",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 10,
    cents_output: 50,
    cents_cache_read: 1,
    cents_cache_write: 20,
    price_breakpoint: {
      input_tokens: 100_000,
      cents_input: 50,
      cents_output: 250,
      cents_cache_read: 5,
      cents_cache_write: 100,
    },
    aaii_4_3_2: 43,
    aaii_5_0: 36,
    chars_per_token: 2.3,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "high"}),
  },
  {
    llm_model_name: "claude-haiku-5.5-low",
    llm_model_code: "claude-haiku-5-5",
    llm_api_code: "anthropic",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 10,
    cents_output: 50,
    cents_cache_read: 1,
    cents_cache_write: 20,
    price_breakpoint: {
      input_tokens: 100_000,
      cents_input: 50,
      cents_output: 250,
      cents_cache_read: 5,
      cents_cache_write: 100,
    },
    aaii_4_3_2: 43,
    aaii_5_0: 36,
    chars_per_token: 2.3,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "low"}),
  },
  {
    llm_model_name: "claude-haiku-5.5-none",
    llm_model_code: "claude-haiku-5-5",
    llm_api_code: "anthropic",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 10,
    cents_output: 50,
    cents_cache_read: 1,
    cents_cache_write: 20,
    price_breakpoint: {
      input_tokens: 100_000,
      cents_input: 50,
      cents_output: 250,
      cents_cache_read: 5,
      cents_cache_write: 100,
    },
    aaii_4_3_2: 43,
    aaii_5_0: 36,
    chars_per_token: 2.3,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "none"}),
  },
  {
    // Opus 5.5 can not have thinking turned off at any effort level (an explicit ‘disabled’ is a
    // 400), so like Fable 5.1 it offers a low variant where Opus 5 offered a ‘none’ one. Its API
    // default effort is ‘medium’ rather than ‘high’, which is why both variants name their level
    // explicitly. The cache write is the one-hour rate, twice the input price
    llm_model_name: "claude-opus-5.5-high",
    llm_model_code: "claude-opus-5-5",
    llm_api_code: "anthropic",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 400,
    cents_output: 2000,
    cents_cache_read: 20,
    cents_cache_write: 800,
    price_breakpoint: undefined,
    aaii_4_3_2: 58,
    aaii_5_0: 58,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "high"}),
  },
  {
    llm_model_name: "claude-opus-5.5-low",
    llm_model_code: "claude-opus-5-5",
    llm_api_code: "anthropic",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 400,
    cents_output: 2000,
    cents_cache_read: 20,
    cents_cache_write: 800,
    price_breakpoint: undefined,
    aaii_4_3_2: 58,
    aaii_5_0: 58,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "low"}),
  },
  {
    // Sonnet 5.5 rejects ‘thinking: disabled’ and asks for ‘thinking: between_tools’ instead,
    // which the Anthropic provider does not yet offer, so there is no ‘none’ variant
    llm_model_name: "claude-sonnet-5.5-high",
    llm_model_code: "claude-sonnet-5-5",
    llm_api_code: "anthropic",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1000,
    cents_cache_read: 10,
    cents_cache_write: 400,
    price_breakpoint: undefined,
    aaii_4_3_2: 56,
    aaii_5_0: 54,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "high"}),
  },
  {
    llm_model_name: "claude-sonnet-5.5-low",
    llm_model_code: "claude-sonnet-5-5",
    llm_api_code: "anthropic",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1000,
    cents_cache_read: 10,
    cents_cache_write: 400,
    price_breakpoint: undefined,
    aaii_4_3_2: 56,
    aaii_5_0: 54,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_anthropic_effort({effort: "low"}),
  },
  {
    // ‘deepseek-flash’ is DeepSeek’s id for V4.1 Flash, which has served the 1017 snapshot since
    // 17 October 2026 and offers no dated id for the September release it replaced; the retired
    // ‘deepseek-v4-flash’ name is still accepted but routes here and is billed at this price.
    // DeepSeek bills peak and off-peak (peak 01:00-04:00 and 06:00-10:00 UTC on weekdays, double
    // these rates), and these are the off-peak rates, so a UK weekday morning costs double. V4 Pro
    // is superseded: it is less capable than this model and several times the price, so it is not
    // catalogued. Artificial Analysis has not yet scored the 1017 snapshot
    llm_model_name: "deepseek-v4.1-flash-1017",
    llm_model_code: "deepseek-flash",
    llm_api_code: "deepseek",
    context_window_input: 1_000_000,
    max_output_tokens: 384_000,
    cents_input: 15,
    cents_output: 60,
    cents_cache_read: 0.3,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: undefined,
    aaii_5_0: 32,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gemini-3.5-flash-lite",
    llm_model_code: "gemini-3.5-flash-lite",
    llm_api_code: "google",
    context_window_input: 1_000_000,
    max_output_tokens: 64_000,
    cents_input: 30,
    cents_output: 250,
    cents_cache_read: 3,
    cents_cache_write: 8.3,
    price_breakpoint: undefined,
    aaii_4_3_2: 22,
    aaii_5_0: 12,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    // Introductory pricing until 2026-12-31; standard pricing is 150/750 from 2027-01-01
    llm_model_name: "gemini-3.8-flash",
    llm_model_code: "gemini-3.8-flash",
    llm_api_code: "google",
    context_window_input: 1_000_000,
    max_output_tokens: 64_000,
    cents_input: 75,
    cents_output: 375,
    cents_cache_read: 7.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 41,
    aaii_5_0: 31,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    // Introductory pricing until 2026-11-30; standard pricing is 400/2000 with a cache read of 20
    // from 2026-12-01. Caching is implicit only, so there is no write price. With no thinking level
    // set it thinks at ‘medium’, and it offers no level that turns thinking off
    llm_model_name: "gemini-4-argon",
    llm_model_code: "gemini-4-argon",
    llm_api_code: "google",
    context_window_input: 1_000_000,
    max_output_tokens: 64_000,
    cents_input: 200,
    cents_output: 1000,
    cents_cache_read: 10,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 53,
    aaii_5_0: 50,
    chars_per_token: 3,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gemma-4-26b-a4b@nextbit",
    llm_model_code: "google/gemma-4-26b-a4b-it",
    llm_api_code: "openrouter",
    context_window_input: 256_000,
    max_output_tokens: 200_000,
    cents_input: 9,
    cents_output: 30,
    cents_cache_read: 5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 17,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "nextbit"}),
  },
  {
    // DeepInfra serves this through four endpoints at different prices (flex, fp8, priority
    // and turbo), and OpenRouter picks among them per request, even when the pin names
    // ‘deepinfra/fp8’. Seven calls in October 2026 were billed at the flex rate twice, the fp8
    // rate four times and the priority rate once. This records the fp8 rate, the one billed
    // most often, and since fp8 publishes no cache price a cached token costs the input price
    llm_model_name: "gemma-4-31b@deepinfra",
    llm_model_code: "google/gemma-4-31b-it",
    llm_api_code: "openrouter",
    context_window_input: 256_000,
    max_output_tokens: 16_000,
    cents_input: 20,
    cents_output: 40,
    cents_cache_read: 20,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 19,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "deepinfra"}),
  },
  {
    llm_model_name: "glm-5.3@z-ai",
    llm_model_code: "z-ai/glm-5.3",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 140,
    cents_output: 440,
    cents_cache_read: 26,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 45,
    aaii_5_0: 32,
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
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 15,
    cents_output: 50,
    cents_cache_read: 3,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 42,
    aaii_5_0: 28,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "z-ai"}),
  },
  {
    llm_model_name: "gpt-4.1-mini",
    llm_model_code: "gpt-4.1-mini",
    llm_api_code: "openai",
    context_window_input: 1_000_000,
    max_output_tokens: 32_000,
    cents_input: 40,
    cents_output: 160,
    cents_cache_read: 10,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 10,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: 0.6,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-4.1-mini@openai",
    llm_model_code: "openai/gpt-4.1-mini",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 32_000,
    cents_input: 40,
    cents_output: 160,
    cents_cache_read: 10,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 10,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: 0.6,
    provider_options: llm_model_provider_options_openrouter({only: "openai"}),
  },
  {
    llm_model_name: "gpt-5",
    llm_model_code: "gpt-5",
    llm_api_code: "openai",
    context_window_input: 400_000,
    max_output_tokens: 128_000,
    cents_input: 125,
    cents_output: 1000,
    cents_cache_read: 12.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 23,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5-minimal",
    llm_model_code: "gpt-5",
    llm_api_code: "openai",
    context_window_input: 400_000,
    max_output_tokens: 128_000,
    cents_input: 125,
    cents_output: 1000,
    cents_cache_read: 12.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 23,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "minimal"}),
  },
  {
    llm_model_name: "gpt-5-mini",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window_input: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    cents_cache_read: 2.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 17,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    llm_model_name: "gpt-5-mini-high",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window_input: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    cents_cache_read: 2.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 17,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-5-mini-low",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window_input: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    cents_cache_read: 2.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 17,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-5-mini-medium",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window_input: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    cents_cache_read: 2.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 17,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-5-mini-minimal",
    llm_model_code: "gpt-5-mini",
    llm_api_code: "openai",
    context_window_input: 400_000,
    max_output_tokens: 128_000,
    cents_input: 25,
    cents_output: 200,
    cents_cache_read: 2.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 17,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "minimal"}),
  },
  {
    llm_model_name: "gpt-5.6-luna-medium",
    llm_model_code: "gpt-5.6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 120,
    cents_cache_read: 2,
    cents_cache_write: 25,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 40,
      cents_output: 180,
      cents_cache_read: 4,
      cents_cache_write: 50,
    },
    aaii_4_3_2: 37,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-5.6-luna-high",
    llm_model_code: "gpt-5.6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 120,
    cents_cache_read: 2,
    cents_cache_write: 25,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 40,
      cents_output: 180,
      cents_cache_read: 4,
      cents_cache_write: 50,
    },
    aaii_4_3_2: 37,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-5.6-luna-low",
    llm_model_code: "gpt-5.6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 120,
    cents_cache_read: 2,
    cents_cache_write: 25,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 40,
      cents_output: 180,
      cents_cache_read: 4,
      cents_cache_write: 50,
    },
    aaii_4_3_2: 37,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-5.6-luna-max",
    llm_model_code: "gpt-5.6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 120,
    cents_cache_read: 2,
    cents_cache_write: 25,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 40,
      cents_output: 180,
      cents_cache_read: 4,
      cents_cache_write: 50,
    },
    aaii_4_3_2: 37,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    llm_model_name: "gpt-5.6-luna-none",
    llm_model_code: "gpt-5.6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 20,
    cents_output: 120,
    cents_cache_read: 2,
    cents_cache_write: 25,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 40,
      cents_output: 180,
      cents_cache_read: 4,
      cents_cache_write: 50,
    },
    aaii_4_3_2: 37,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "none"}),
  },
  {
    llm_model_name: "gpt-5.6-sol-medium",
    llm_model_code: "gpt-5.6-sol",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 400,
    cents_output: 2000,
    cents_cache_read: 40,
    cents_cache_write: 500,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 800,
      cents_output: 3000,
      cents_cache_read: 80,
      cents_cache_write: 1000,
    },
    aaii_4_3_2: 47,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-5.6-sol-high",
    llm_model_code: "gpt-5.6-sol",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 400,
    cents_output: 2000,
    cents_cache_read: 40,
    cents_cache_write: 500,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 800,
      cents_output: 3000,
      cents_cache_read: 80,
      cents_cache_write: 1000,
    },
    aaii_4_3_2: 47,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-5.6-sol-low",
    llm_model_code: "gpt-5.6-sol",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 400,
    cents_output: 2000,
    cents_cache_read: 40,
    cents_cache_write: 500,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 800,
      cents_output: 3000,
      cents_cache_read: 80,
      cents_cache_write: 1000,
    },
    aaii_4_3_2: 47,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-5.6-sol-max",
    llm_model_code: "gpt-5.6-sol",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 400,
    cents_output: 2000,
    cents_cache_read: 40,
    cents_cache_write: 500,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 800,
      cents_output: 3000,
      cents_cache_read: 80,
      cents_cache_write: 1000,
    },
    aaii_4_3_2: 47,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    llm_model_name: "gpt-5.6-sol-none",
    llm_model_code: "gpt-5.6-sol",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 400,
    cents_output: 2000,
    cents_cache_read: 40,
    cents_cache_write: 500,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 800,
      cents_output: 3000,
      cents_cache_read: 80,
      cents_cache_write: 1000,
    },
    aaii_4_3_2: 47,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "none"}),
  },
  {
    llm_model_name: "gpt-5.6-terra-medium",
    llm_model_code: "gpt-5.6-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1200,
    cents_cache_read: 20,
    cents_cache_write: 250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 400,
      cents_output: 1800,
      cents_cache_read: 40,
      cents_cache_write: 500,
    },
    aaii_4_3_2: 42,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-5.6-terra-high",
    llm_model_code: "gpt-5.6-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1200,
    cents_cache_read: 20,
    cents_cache_write: 250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 400,
      cents_output: 1800,
      cents_cache_read: 40,
      cents_cache_write: 500,
    },
    aaii_4_3_2: 42,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-5.6-terra-low",
    llm_model_code: "gpt-5.6-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1200,
    cents_cache_read: 20,
    cents_cache_write: 250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 400,
      cents_output: 1800,
      cents_cache_read: 40,
      cents_cache_write: 500,
    },
    aaii_4_3_2: 42,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-5.6-terra-max",
    llm_model_code: "gpt-5.6-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1200,
    cents_cache_read: 20,
    cents_cache_write: 250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 400,
      cents_output: 1800,
      cents_cache_read: 40,
      cents_cache_write: 500,
    },
    aaii_4_3_2: 42,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    llm_model_name: "gpt-5.6-terra-none",
    llm_model_code: "gpt-5.6-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1200,
    cents_cache_read: 20,
    cents_cache_write: 250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 400,
      cents_output: 1800,
      cents_cache_read: 40,
      cents_cache_write: 500,
    },
    aaii_4_3_2: 42,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "none"}),
  },
  {
    // OpenAI publishes a 1,050,000 window for the GPT-5.6 and GPT-6 families. Probing GPT-6
    // Luna through the Codex backend found 921,858 input tokens the largest prompt accepted and
    // 921,859 rejected, each confirmed twice; why the limit sits there is not known, and the
    // other models were not probed. 920,000 is recorded for every entry of both families as a
    // round figure just below that limit.
    // Astra’s documented efforts are ‘low’ through ‘max’ with no ‘none’, so unlike the
    // GPT-5.6 family there is no non-reasoning variant to offer
    llm_model_name: "gpt-6-astra-medium",
    llm_model_code: "gpt-6-astra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 1000,
    cents_output: 5000,
    cents_cache_read: 100,
    cents_cache_write: 1250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 2000,
      cents_output: 7500,
      cents_cache_read: 200,
      cents_cache_write: 2500,
    },
    aaii_4_3_2: 53,
    aaii_5_0: 57,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-6-astra-high",
    llm_model_code: "gpt-6-astra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 1000,
    cents_output: 5000,
    cents_cache_read: 100,
    cents_cache_write: 1250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 2000,
      cents_output: 7500,
      cents_cache_read: 200,
      cents_cache_write: 2500,
    },
    aaii_4_3_2: 53,
    aaii_5_0: 57,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-6-astra-low",
    llm_model_code: "gpt-6-astra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 1000,
    cents_output: 5000,
    cents_cache_read: 100,
    cents_cache_write: 1250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 2000,
      cents_output: 7500,
      cents_cache_read: 200,
      cents_cache_write: 2500,
    },
    aaii_4_3_2: 53,
    aaii_5_0: 57,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-6-astra-max",
    llm_model_code: "gpt-6-astra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 1000,
    cents_output: 5000,
    cents_cache_read: 100,
    cents_cache_write: 1250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 2000,
      cents_output: 7500,
      cents_cache_read: 200,
      cents_cache_write: 2500,
    },
    aaii_4_3_2: 53,
    aaii_5_0: 57,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    llm_model_name: "gpt-6-luna-medium",
    llm_model_code: "gpt-6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 10,
    cents_output: 50,
    cents_cache_read: 1,
    cents_cache_write: 12.5,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 20,
      cents_output: 75,
      cents_cache_read: 2,
      cents_cache_write: 25,
    },
    aaii_4_3_2: 37,
    aaii_5_0: 28,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-6-luna-high",
    llm_model_code: "gpt-6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 10,
    cents_output: 50,
    cents_cache_read: 1,
    cents_cache_write: 12.5,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 20,
      cents_output: 75,
      cents_cache_read: 2,
      cents_cache_write: 25,
    },
    aaii_4_3_2: 37,
    aaii_5_0: 28,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-6-luna-low",
    llm_model_code: "gpt-6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 10,
    cents_output: 50,
    cents_cache_read: 1,
    cents_cache_write: 12.5,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 20,
      cents_output: 75,
      cents_cache_read: 2,
      cents_cache_write: 25,
    },
    aaii_4_3_2: 37,
    aaii_5_0: 28,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-6-luna-max",
    llm_model_code: "gpt-6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 10,
    cents_output: 50,
    cents_cache_read: 1,
    cents_cache_write: 12.5,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 20,
      cents_output: 75,
      cents_cache_read: 2,
      cents_cache_write: 25,
    },
    aaii_4_3_2: 37,
    aaii_5_0: 28,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    llm_model_name: "gpt-6-luna-none",
    llm_model_code: "gpt-6-luna",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 10,
    cents_output: 50,
    cents_cache_read: 1,
    cents_cache_write: 12.5,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 20,
      cents_output: 75,
      cents_cache_read: 2,
      cents_cache_write: 25,
    },
    aaii_4_3_2: 37,
    aaii_5_0: 28,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "none"}),
  },
  {
    // GPT-6.1 Sol rejects ‘none’ and ‘minimal’, so there is no non-reasoning variant
    llm_model_name: "gpt-6.1-sol-medium",
    llm_model_code: "gpt-6.1-sol",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1000,
    cents_cache_read: 10,
    cents_cache_write: 250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 400,
      cents_output: 1500,
      cents_cache_read: 20,
      cents_cache_write: 500,
    },
    aaii_4_3_2: 52,
    aaii_5_0: 55,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-6.1-sol-high",
    llm_model_code: "gpt-6.1-sol",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1000,
    cents_cache_read: 10,
    cents_cache_write: 250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 400,
      cents_output: 1500,
      cents_cache_read: 20,
      cents_cache_write: 500,
    },
    aaii_4_3_2: 52,
    aaii_5_0: 55,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-6.1-sol-low",
    llm_model_code: "gpt-6.1-sol",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1000,
    cents_cache_read: 10,
    cents_cache_write: 250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 400,
      cents_output: 1500,
      cents_cache_read: 20,
      cents_cache_write: 500,
    },
    aaii_4_3_2: 52,
    aaii_5_0: 55,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-6.1-sol-max",
    llm_model_code: "gpt-6.1-sol",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1000,
    cents_cache_read: 10,
    cents_cache_write: 250,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 400,
      cents_output: 1500,
      cents_cache_read: 20,
      cents_cache_write: 500,
    },
    aaii_4_3_2: 52,
    aaii_5_0: 55,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    // GPT-6.1 Terra rejects ‘minimal’ but accepts ‘none’, so it has a non-reasoning variant
    llm_model_name: "gpt-6.1-terra-medium",
    llm_model_code: "gpt-6.1-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 100,
    cents_output: 500,
    cents_cache_read: 5,
    cents_cache_write: 125,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 200,
      cents_output: 750,
      cents_cache_read: 10,
      cents_cache_write: 250,
    },
    aaii_4_3_2: undefined,
    aaii_5_0: 51,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "gpt-6.1-terra-high",
    llm_model_code: "gpt-6.1-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 100,
    cents_output: 500,
    cents_cache_read: 5,
    cents_cache_write: 125,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 200,
      cents_output: 750,
      cents_cache_read: 10,
      cents_cache_write: 250,
    },
    aaii_4_3_2: undefined,
    aaii_5_0: 51,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "gpt-6.1-terra-low",
    llm_model_code: "gpt-6.1-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 100,
    cents_output: 500,
    cents_cache_read: 5,
    cents_cache_write: 125,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 200,
      cents_output: 750,
      cents_cache_read: 10,
      cents_cache_write: 250,
    },
    aaii_4_3_2: undefined,
    aaii_5_0: 51,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "gpt-6.1-terra-max",
    llm_model_code: "gpt-6.1-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 100,
    cents_output: 500,
    cents_cache_read: 5,
    cents_cache_write: 125,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 200,
      cents_output: 750,
      cents_cache_read: 10,
      cents_cache_write: 250,
    },
    aaii_4_3_2: undefined,
    aaii_5_0: 51,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "max"}),
  },
  {
    llm_model_name: "gpt-6.1-terra-none",
    llm_model_code: "gpt-6.1-terra",
    llm_api_code: "openai",
    context_window_input: 920_000, // just below the measured 921,858, see the note on gpt-6-astra-medium
    max_output_tokens: 128_000,
    cents_input: 100,
    cents_output: 500,
    cents_cache_read: 5,
    cents_cache_write: 125,
    price_breakpoint: {
      input_tokens: 272_000,
      cents_input: 200,
      cents_output: 750,
      cents_cache_read: 10,
      cents_cache_write: 250,
    },
    aaii_4_3_2: undefined,
    aaii_5_0: 51,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openai({reasoning_effort: "none"}),
  },
  {
    llm_model_name: "gpt-oss-120b@cerebras",
    llm_model_code: "openai/gpt-oss-120b",
    llm_api_code: "openrouter",
    context_window_input: 128_000,
    max_output_tokens: 40_000,
    cents_input: 35,
    cents_output: 75,
    cents_cache_read: 35,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 12,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "cerebras"}),
  },
  {
    llm_model_name: "gpt-oss-120b@groq",
    llm_model_code: "openai/gpt-oss-120b",
    llm_api_code: "openrouter",
    context_window_input: 128_000,
    max_output_tokens: 64_000,
    cents_input: 15,
    cents_output: 60,
    cents_cache_read: 7.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 12,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "groq"}),
  },
  {
    // xAI charges the higher rates once a prompt reaches 200,000 tokens rather than once it
    // passes them, so the breakpoint is recorded one token lower
    llm_model_name: "grok-4.7-high",
    llm_model_code: "x-ai/grok-4.7",
    llm_api_code: "openrouter",
    context_window_input: 500_000,
    max_output_tokens: 450_000,
    cents_input: 200,
    cents_output: 600,
    cents_cache_read: 50,
    cents_cache_write: undefined,
    price_breakpoint: {
      input_tokens: 199_999,
      cents_input: 400,
      cents_output: 1200,
      cents_cache_read: 100,
      cents_cache_write: undefined,
    },
    aaii_4_3_2: 46,
    aaii_5_0: 35,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "high"}),
  },
  {
    llm_model_name: "grok-4.7-low",
    llm_model_code: "x-ai/grok-4.7",
    llm_api_code: "openrouter",
    context_window_input: 500_000,
    max_output_tokens: 450_000,
    cents_input: 200,
    cents_output: 600,
    cents_cache_read: 50,
    cents_cache_write: undefined,
    price_breakpoint: {
      input_tokens: 199_999,
      cents_input: 400,
      cents_output: 1200,
      cents_cache_read: 100,
      cents_cache_write: undefined,
    },
    aaii_4_3_2: 46,
    aaii_5_0: 35,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "low"}),
  },
  {
    llm_model_name: "grok-4.7-medium",
    llm_model_code: "x-ai/grok-4.7",
    llm_api_code: "openrouter",
    context_window_input: 500_000,
    max_output_tokens: 450_000,
    cents_input: 200,
    cents_output: 600,
    cents_cache_read: 50,
    cents_cache_write: undefined,
    price_breakpoint: {
      input_tokens: 199_999,
      cents_input: 400,
      cents_output: 1200,
      cents_cache_read: 100,
      cents_cache_write: undefined,
    },
    aaii_4_3_2: 46,
    aaii_5_0: 35,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "medium"}),
  },
  {
    llm_model_name: "grok-4.7-xhigh",
    llm_model_code: "x-ai/grok-4.7",
    llm_api_code: "openrouter",
    context_window_input: 500_000,
    max_output_tokens: 450_000,
    cents_input: 200,
    cents_output: 600,
    cents_cache_read: 50,
    cents_cache_write: undefined,
    price_breakpoint: {
      input_tokens: 199_999,
      cents_input: 400,
      cents_output: 1200,
      cents_cache_read: 100,
      cents_cache_write: undefined,
    },
    aaii_4_3_2: 46,
    aaii_5_0: 35,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({reasoning_effort: "xhigh"}),
  },
  {
    // OpenRouter describes a no-think default with ‘low’ and ‘high’ modes on top, but a plain
    // call returns reasoning tokens, so this is marked as reasoning by default. The endpoint
    // does not accept ‘tools’, so this entry can not serve tool-calling work. Tencent prices by
    // time of day: these are the rates from 16:00 to midnight UTC, and from midnight to 16:00 it
    // charges 13.2 for input, 52.8 for output and 3.3 for a cache read
    llm_model_name: "hy3@tencent",
    llm_model_code: "tencent/hy3",
    llm_api_code: "openrouter",
    context_window_input: 256_000,
    max_output_tokens: 128_000,
    cents_input: 8,
    cents_output: 33,
    cents_cache_read: 2,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 25,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "tencent"}),
  },
  {
    // Moonshot serves two endpoints, the second ‘highspeed’ at double these rates; every test
    // call was billed at these
    llm_model_name: "kimi-k3.1-pro@moonshot",
    llm_model_code: "moonshotai/kimi-k3.1-pro",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 1000,
    cents_cache_read: 20,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: undefined,
    aaii_5_0: 46,
    chars_per_token: 3.3,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "moonshotai"}),
  },
  {
    // Ant Group’s 124B MoE with 5.1B active. DeepInfra serves it at the standard rate with a
    // 128K window; Novita offers the full 256K at a third of the price, but that is a 65%
    // promotion (‘pricing.discount’ 0.65) with no stated end, so the pin stays here
    llm_model_name: "ling-3.0-flash@deepinfra",
    llm_model_code: "inclusionai/ling-3.0-flash",
    llm_api_code: "openrouter",
    context_window_input: 128_000,
    max_output_tokens: 32_000,
    cents_input: 6,
    cents_output: 18,
    cents_cache_read: 1.2,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 25,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "deepinfra"}),
  },
  {
    // inclusionAI’s 560B MoE with 25B active. Both providers bill a quarter of these list rates,
    // a 75% discount (‘pricing.discount’ 0.75) with no stated end, so the list rates are kept.
    // DeepInfra’s endpoint was rate-limited upstream when this was added, so the pin is Novita,
    // whose endpoint offers no structured output
    llm_model_name: "ling-3.1-flash@novita",
    llm_model_code: "inclusionai/ling-3.1-flash",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 256_000,
    cents_input: 30,
    cents_output: 90,
    cents_cache_read: 6,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: undefined,
    aaii_5_0: undefined,
    chars_per_token: 3,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "novita"}),
  },
  {
    llm_model_name: "llama-4-maverick@parasail",
    llm_model_code: "meta-llama/llama-4-maverick",
    llm_api_code: "openrouter",
    context_window_input: 512_000,
    max_output_tokens: 32_000,
    cents_input: 35,
    cents_output: 100,
    cents_cache_read: 17,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 10,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "parasail"}),
  },
  {
    // DeepInfra serves this through three endpoints at different prices (flex, fp8 and
    // priority), and OpenRouter picks among them per request. Seven calls in October 2026 were
    // all billed at the priority rate, which this records; the fp8 endpoint caps output at
    // 16,384 tokens, and since none of them publishes a cache price a cached token costs the
    // input price. Groq, the previous pin, no longer serves the model
    llm_model_name: "llama-4-scout@deepinfra",
    llm_model_code: "meta-llama/llama-4-scout",
    llm_api_code: "openrouter",
    context_window_input: 320_000,
    max_output_tokens: 16_000,
    cents_input: 15,
    cents_output: 45,
    cents_cache_read: 15,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 8,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "deepinfra"}),
  },
  {
    llm_model_name: "mercury-2",
    llm_model_code: "inception/mercury-2",
    llm_api_code: "openrouter",
    context_window_input: 128_000,
    max_output_tokens: 50_000,
    cents_input: 25,
    cents_output: 75,
    cents_cache_read: 2.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 14,
    aaii_5_0: undefined,
    default_reasoning: false,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: undefined,
  },
  {
    // Inception’s diffusion model, served only by Inception itself. OpenRouter reports an 80%
    // discount on the list prices of $0.20 and $0.75 (‘pricing.discount’ 0.8) with no stated
    // end. It has run since at least September 2026, so these are the discounted prices
    llm_model_name: "mercury-2.5",
    llm_model_code: "inception/mercury-2.5",
    llm_api_code: "openrouter",
    context_window_input: 260_000,
    max_output_tokens: 64_000,
    cents_input: 4,
    cents_output: 15,
    cents_cache_read: 0.4,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: undefined,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "inception"}),
  },
  {
    llm_model_name: "mimo-v2.6-flash",
    llm_model_code: "xiaomi/mimo-v2.6-flash",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 14,
    cents_output: 28,
    cents_cache_read: 0.28,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 38,
    aaii_5_0: 27,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "xiaomi"}),
  },
  {
    llm_model_name: "mimo-v2.6-pro",
    llm_model_code: "xiaomi/mimo-v2.6-pro",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 43.5,
    cents_output: 87,
    cents_cache_read: 0.36,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 46,
    aaii_5_0: 30,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "xiaomi"}),
  },
  {
    // MiniMax bills double these rates from 01:00 to 15:00 UTC, which covers a UK working
    // morning; these are the rates for the rest of the day
    llm_model_name: "minimax-m3.1-flash",
    llm_model_code: "minimax/minimax-m3.1-flash",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 512_000,
    cents_input: 7.5,
    cents_output: 30,
    cents_cache_read: 0.75,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: undefined,
    aaii_5_0: 29,
    chars_per_token: 3.2,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "minimax"}),
  },
  {
    // A public preview. These are the list rates: launch pricing of half these ran for two weeks
    // from 2026-10-06, so it lapses around 2026-10-20. Mistral serves it through three endpoints
    // and OpenRouter picks among them per request; the EU one caps the window at 524,288, so that
    // is the figure recorded. With no effort set it reasons
    llm_model_name: "mistral-large-4",
    llm_model_code: "mistralai/mistral-large-4-0",
    llm_api_code: "openrouter",
    context_window_input: 500_000,
    max_output_tokens: 256_000,
    cents_input: 136,
    cents_output: 418,
    cents_cache_read: 14,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 38,
    aaii_5_0: 26,
    chars_per_token: 3.4,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "mistral"}),
  },
  {
    // The contributor tier of Muse Spark 1.3, priced far below the standard tier in exchange
    // for Meta training future models on the prompts and completions sent to it, so keep real
    // content off this entry. The standard tier is ‘meta/muse-spark-1.3’ at 125/425 and is not
    // catalogued
    llm_model_name: "muse-spark-1.3-contributor",
    llm_model_code: "meta/muse-spark-1.3-contributor",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 10,
    cents_output: 20,
    cents_cache_read: 0.2,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 48,
    aaii_5_0: 36,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "meta"}),
  },
  {
    // With no effort set the model chooses its own, and it can not be told not to reason. Meta
    // publishes no output cap; OpenRouter’s 943,718 is just 90% of the window, so this follows
    // the Muse Spark entry
    llm_model_name: "muse-wonder",
    llm_model_code: "meta/muse-wonder",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 400,
    cents_output: 2000,
    cents_cache_read: 20,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: 52,
    aaii_5_0: 43,
    chars_per_token: 3.4,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "meta"}),
  },
  {
    // DeepInfra, the previous pin, no longer serves the model
    llm_model_name: "qwen3.8-2.4t-a95b@alibaba",
    llm_model_code: "qwen/qwen3.8-2.4t-a95b",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 600,
    cents_cache_read: 25,
    cents_cache_write: 250,
    price_breakpoint: undefined,
    aaii_4_3_2: 40,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "alibaba"}),
  },
  {
    llm_model_name: "qwen3.8-flash@alibaba",
    llm_model_code: "qwen/qwen3.8-flash",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 15,
    cents_output: 47,
    cents_cache_read: 1.6,
    cents_cache_write: 20,
    price_breakpoint: undefined,
    aaii_4_3_2: 40,
    aaii_5_0: undefined,
    default_reasoning: true,
    has_structured_json: true,
    recommended_temperature: undefined,
    provider_options: llm_model_provider_options_openrouter({only: "alibaba"}),
  },
  {
    llm_model_name: "qwen3.8-max@alibaba",
    llm_model_code: "qwen/qwen3.8-max",
    llm_api_code: "openrouter",
    context_window_input: 1_000_000,
    max_output_tokens: 128_000,
    cents_input: 200,
    cents_output: 600,
    cents_cache_read: 25,
    cents_cache_write: 250,
    price_breakpoint: undefined,
    aaii_4_3_2: 45,
    aaii_5_0: 34,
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
