import {afterAll, beforeAll, describe, expect, spyOn, test} from "#test-harness"

import * as abort from "../src/lib_abort.js"
import type {LlmModelDetail, LlmModelRoute} from "../src/lib_llm_model.js"
import {
  LLM_MODEL_DETAILS,
  llm_model_check_known,
  llm_model_find_detail,
  llm_model_get_choices,
  llm_model_get_details,
  llm_model_provider_options_anthropic,
  llm_model_provider_options_anthropic_effort,
  llm_model_provider_options_google,
  llm_model_provider_options_openai,
  llm_model_provider_options_openrouter,
} from "../src/lib_llm_model.js"

// The route an entry prefers, which is the one used wherever its key is present. This avoids
// lib_array_get because some of the projects that share this test do not carry it
function first_route(detail: LlmModelDetail): LlmModelRoute {
  const [route] = detail.routes

  if (route === undefined) {
    throw new Error(`No route for ${detail.llm_model_name}`)
  }

  return route
}

// The reasoning effort a route sends, read from whichever provider’s form its options take
function route_effort(route: LlmModelRoute): string | undefined {
  const options = JSON.stringify(route.provider_options ?? {})

  if (options.includes('"type":"disabled"')) {
    return "none"
  }

  return /"(?:effort|reasoningEffort)":"([a-z]+)"/.exec(options)?.[1] ?? undefined
}

describe("llm_model_provider_options_anthropic", () => {
  test("returns thinking-enabled options when thinking is true", () => {
    expect(llm_model_provider_options_anthropic({thinking: true})).toEqual({
      anthropic: {thinking: {type: "enabled", budgetTokens: 1024}},
    })
  })

  test("returns undefined when thinking is false", () => {
    expect(llm_model_provider_options_anthropic({thinking: false})).toBeUndefined()
  })
})

describe("llm_model_provider_options_anthropic_effort", () => {
  test("enables adaptive thinking at the requested effort", () => {
    expect(llm_model_provider_options_anthropic_effort({effort: "high"})).toEqual({
      anthropic: {effort: "high", thinking: {type: "adaptive"}},
    })
  })

  test("disables thinking for none", () => {
    expect(llm_model_provider_options_anthropic_effort({effort: "none"})).toEqual({
      anthropic: {thinking: {type: "disabled"}},
    })
  })
})

describe("llm_model_provider_options_google", () => {
  test("wraps the thinking level in a thinkingConfig", () => {
    expect(llm_model_provider_options_google({thinking_level: "high"})).toEqual({
      google: {thinkingConfig: {thinkingLevel: "high"}},
    })
  })
})

describe("llm_model_provider_options_openai", () => {
  test("wraps the reasoning effort", () => {
    expect(llm_model_provider_options_openai({reasoning_effort: "minimal"})).toEqual({
      openai: {reasoningEffort: "minimal"},
    })
  })
})

describe("llm_model_provider_options_openrouter", () => {
  test("sets reasoning effort", () => {
    expect(llm_model_provider_options_openrouter({reasoning_effort: "medium"})).toEqual({
      openrouter: {reasoning: {effort: "medium"}},
    })
  })

  test("combines provider only and thinking when both supplied", () => {
    expect(llm_model_provider_options_openrouter({only: "deepseek", thinking: true})).toEqual({
      openrouter: {provider: {only: ["deepseek"]}, thinking: true},
    })
  })

  test("returns thinking only when only is omitted", () => {
    expect(llm_model_provider_options_openrouter({thinking: false})).toEqual({
      openrouter: {thinking: false},
    })
  })

  test("returns provider only when thinking is omitted", () => {
    expect(llm_model_provider_options_openrouter({only: "groq"})).toEqual({
      openrouter: {provider: {only: ["groq"]}},
    })
  })

  test("returns undefined when neither is supplied", () => {
    expect(llm_model_provider_options_openrouter({})).toBeUndefined()
  })
})

const fake_details: Array<LlmModelDetail> = [
  {
    llm_model_name: "alpha",
    routes: [{llm_api_code: "openai", llm_model_code: "alpha-code", provider_options: undefined}],
    context_window_input: 1000,
    max_output_tokens: 100,
    cents_input: 5,
    cents_output: 10,
    cents_cache_read: 0.5,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: undefined,
    aaii_5_0_1: undefined,
    default_reasoning: false,
    has_structured_json: true,
    recommended_temperature: undefined,
  },
  {
    llm_model_name: "beta",
    routes: [{llm_api_code: "anthropic", llm_model_code: "beta-code", provider_options: undefined}],
    context_window_input: 2000,
    max_output_tokens: 200,
    cents_input: 15,
    cents_output: 20,
    cents_cache_read: 1.5,
    cents_cache_write: 30,
    price_breakpoint: undefined,
    aaii_4_3_2: 40,
    aaii_5_0_1: 30,
    default_reasoning: true,
    has_structured_json: false,
    recommended_temperature: 0.5,
  },
]

describe("llm_model_get_choices", () => {
  test("returns the model names in order", () => {
    expect(llm_model_get_choices({llm_model_details: fake_details})).toEqual(["alpha", "beta"])
  })

  test("returns an empty array for no details", () => {
    expect(llm_model_get_choices({llm_model_details: []})).toEqual([])
  })
})

describe("llm_model_find_detail", () => {
  test("finds a detail by exact name", () => {
    const detail = llm_model_find_detail({llm_model_details: fake_details, llm_model_name: "beta"})
    expect(first_route(detail).llm_model_code).toBe("beta-code")
    expect(first_route(detail).llm_api_code).toBe("anthropic")
  })
})

describe("the z.ai and Meta OpenRouter models", () => {
  test("resolve to their slugs, prices and provider pins", () => {
    const details = llm_model_get_details({
      llm_model_names: ["glm-5.3@z-ai", "glm-5.3-flash@z-ai", "muse-spark-1.3-contributor"],
    })

    expect(details.map((detail) => first_route(detail).llm_model_code)).toEqual([
      "z-ai/glm-5.3",
      "z-ai/glm-5.3-flash",
      "meta/muse-spark-1.3-contributor",
    ])

    expect(details.map((detail) => [detail.cents_input, detail.cents_output])).toEqual([
      [140, 440],
      [15, 50],
      [10, 20],
    ])

    for (const detail of details) {
      expect(first_route(detail).llm_api_code).toBe("openrouter")
      // Every one of these three reasons by default and can not be asked not to
      expect(detail.default_reasoning).toBe(true)
    }

    expect(details.map((detail) => first_route(detail).provider_options)).toEqual([
      {openrouter: {provider: {only: ["z-ai"]}}},
      {openrouter: {provider: {only: ["z-ai"]}}},
      {openrouter: {provider: {only: ["meta"]}}},
    ])
  })
})

describe("the routes of each catalogue entry", () => {
  const details = LLM_MODEL_DETAILS as ReadonlyArray<LlmModelDetail>

  test("give every entry at least one route", () => {
    for (const detail of details) {
      expect([detail.llm_model_name, detail.routes.length > 0]).toEqual([detail.llm_model_name, true])
    }
  })

  // A second route through the same API uses the same key, so it could never be reached
  test("never send two routes of one entry through the same API", () => {
    for (const detail of details) {
      const codes = detail.routes.map((route) => route.llm_api_code)
      expect([detail.llm_model_name, new Set(codes).size]).toEqual([detail.llm_model_name, codes.length])
    }
  })

  // The pin keeps a route on the upstream whose rates the entry records, whichever route is taken
  test("pin every OpenRouter route to one provider", () => {
    for (const detail of details) {
      for (const route of detail.routes) {
        if (route.llm_api_code !== "openrouter") {
          continue
        }

        const only = route.provider_options?.["openrouter"]?.["provider"]
        expect([detail.llm_model_name, only]).toEqual([detail.llm_model_name, {only: [expect.any(String)]}])
      }
    }
  })

  // A direct provider’s fallback goes to the same upstream through OpenRouter, so it is billed at
  // the rates the entry records
  test("follow every direct route with OpenRouter pinned to the same upstream", () => {
    const UPSTREAMS: Record<string, string> = {
      anthropic: "anthropic",
      deepseek: "deepseek",
      google: "google-ai-studio",
      openai: "openai",
    }

    for (const detail of details) {
      const direct = first_route(detail)

      if (direct.llm_api_code === "openrouter") {
        expect([detail.llm_model_name, detail.routes.length]).toEqual([detail.llm_model_name, 1])
        continue
      }

      const fallback = detail.routes.map((route) => [
        route.llm_api_code,
        route.provider_options?.["openrouter"]?.["provider"],
      ])

      expect([detail.llm_model_name, fallback]).toEqual([
        detail.llm_model_name,
        [
          [direct.llm_api_code, undefined],
          ["openrouter", {only: [UPSTREAMS[direct.llm_api_code]]}],
        ],
      ])
    }
  })

  test("give the OpenRouter fallbacks OpenRouter’s names for the direct models", () => {
    const pairs = LLM_MODEL_DETAILS.filter((detail) =>
      ["claude-haiku-5.5-none", "deepseek-v4.1-flash-1017", "gpt-6.1-terra-high"].includes(detail.llm_model_name),
    ).map((detail) => detail.routes.map((route) => route.llm_model_code))

    expect(pairs).toEqual([
      ["claude-haiku-5-5", "anthropic/claude-haiku-5.5"],
      ["deepseek-flash", "deepseek/deepseek-v4.1-flash-1017"],
      ["gpt-6.1-terra", "openai/gpt-6.1-terra"],
    ])
  })
})

describe("llm_model_get_details", () => {
  test("filters the canonical details to the requested names", () => {
    const details = llm_model_get_details({llm_model_names: ["claude-opus-5.5-high", "gpt-6-luna-none"]})
    const names = details.map((detail) => detail.llm_model_name)
    expect(names).toEqual(["claude-opus-5.5-high", "gpt-6-luna-none"])
  })

  test("returns an empty array when no names are requested", () => {
    expect(llm_model_get_details({llm_model_names: []})).toEqual([])
  })

  test("contains the pending models and reasoning variants", () => {
    const details = llm_model_get_details({
      llm_model_names: ["claude-fable-5.2-high", "claude-sonnet-5.5-high", "gpt-5.6-sol-high", "grok-4.7-high"],
    })

    expect(details.map((detail) => detail.llm_model_name)).toEqual([
      "claude-fable-5.2-high",
      "claude-sonnet-5.5-high",
      "gpt-5.6-sol-high",
      "grok-4.7-high",
    ])
  })

  test("contains the flagship successors at their vendors’ list prices", () => {
    const details = llm_model_get_details({
      llm_model_names: ["claude-fable-5.2-high", "gemini-3.8-flash", "gpt-6-astra-high"],
    })

    expect(details.map((detail) => [first_route(detail).llm_model_code, first_route(detail).llm_api_code])).toEqual([
      ["claude-fable-5-2", "anthropic"],
      ["gemini-3.8-flash", "google"],
      ["gpt-6-astra", "openai"],
    ])

    expect(details.map((detail) => [detail.cents_input, detail.cents_output])).toEqual([
      [800, 4000],
      [75, 375],
      [1000, 5000],
    ])

    // Astra’s published window is 1,050,000, but the catalogue records 920,000, just below the
    // 921,858 input limit measured on Luna through the Codex backend
    expect(details.map((detail) => detail.context_window_input)).toEqual([1_000_000, 1_000_000, 920_000])

    for (const detail of details) {
      expect(detail.default_reasoning).toBe(true)
    }
  })

  test("pins the single-provider OpenRouter addition at its standing rate", () => {
    const details = llm_model_get_details({llm_model_names: ["ling-3.0-flash@deepinfra"]})

    expect(
      details.map((detail) => [first_route(detail).llm_model_code, detail.cents_input, detail.cents_output]),
    ).toEqual([["inclusionai/ling-3.0-flash", 6, 18]])

    expect(details.map((detail) => first_route(detail).provider_options)).toEqual([
      {openrouter: {provider: {only: ["deepinfra"]}}},
    ])
  })

  test("prices the October 2026 audit corrections at their pinned providers’ rates", () => {
    const details = llm_model_get_details({
      llm_model_names: [
        "claude-fable-5.2-high",
        "gemma-4-26b-a4b@nextbit",
        "gemma-4-31b@deepinfra",
        "gpt-6-astra-high",
        "grok-4.7-high",
      ],
    })

    expect(
      details.map((detail) => [
        detail.llm_model_name,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.cents_cache_write,
      ]),
    ).toEqual([
      ["claude-fable-5.2-high", 800, 4000, 20, 1600],
      ["gemma-4-26b-a4b@nextbit", 9, 30, 5, undefined],
      ["gemma-4-31b@deepinfra", 20, 40, 20, undefined],
      ["gpt-6-astra-high", 1000, 5000, 100, 1250],
      ["grok-4.7-high", 200, 600, 50, undefined],
    ])
  })

  test("pins Llama 4 Scout and Qwen3.8 2.4T to providers that still serve them", () => {
    const details = llm_model_get_details({
      llm_model_names: ["llama-4-scout@deepinfra", "qwen3.8-2.4t-a95b@alibaba"],
    })

    expect(
      details.map((detail) => [
        first_route(detail).llm_model_code,
        detail.context_window_input,
        detail.max_output_tokens,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.cents_cache_write,
      ]),
    ).toEqual([
      ["meta-llama/llama-4-scout", 320_000, 16_000, 15, 45, 15, undefined],
      ["qwen/qwen3.8-2.4t-a95b", 1_000_000, 128_000, 200, 600, 25, 250],
    ])

    expect(details.map((detail) => first_route(detail).provider_options)).toEqual([
      {openrouter: {provider: {only: ["deepinfra"]}}},
      {openrouter: {provider: {only: ["alibaba"]}}},
    ])
  })

  test("records each provider’s input-size price breakpoint and the rates above it", () => {
    const details = llm_model_get_details({
      llm_model_names: [
        "claude-haiku-5.5-none",
        "gpt-5.6-luna-none",
        "gpt-5.6-sol-none",
        "gpt-5.6-terra-none",
        "gpt-6-astra-high",
        "gpt-6-luna-none",
        "gpt-6.1-sol-high",
        "grok-4.7-high",
      ],
    })

    expect(details.map((detail) => [first_route(detail).llm_model_code, detail.price_breakpoint])).toEqual([
      [
        "claude-haiku-5-5",
        {input_tokens: 100_000, cents_input: 50, cents_output: 250, cents_cache_read: 5, cents_cache_write: 100},
      ],
      [
        "gpt-5.6-luna",
        {input_tokens: 272_000, cents_input: 40, cents_output: 180, cents_cache_read: 4, cents_cache_write: 50},
      ],
      [
        "gpt-5.6-sol",
        {input_tokens: 272_000, cents_input: 800, cents_output: 3000, cents_cache_read: 80, cents_cache_write: 1000},
      ],
      [
        "gpt-5.6-terra",
        {input_tokens: 272_000, cents_input: 400, cents_output: 1800, cents_cache_read: 40, cents_cache_write: 500},
      ],
      [
        "gpt-6-astra",
        {input_tokens: 272_000, cents_input: 2000, cents_output: 7500, cents_cache_read: 200, cents_cache_write: 2500},
      ],
      [
        "gpt-6-luna",
        {input_tokens: 272_000, cents_input: 20, cents_output: 75, cents_cache_read: 2, cents_cache_write: 25},
      ],
      [
        "gpt-6.1-sol",
        {input_tokens: 272_000, cents_input: 400, cents_output: 1500, cents_cache_read: 20, cents_cache_write: 500},
      ],
      // xAI charges from 200,000 onwards rather than above it, so the breakpoint is one token lower
      [
        "x-ai/grok-4.7",
        {
          input_tokens: 199_999,
          cents_input: 400,
          cents_output: 1200,
          cents_cache_read: 100,
          cents_cache_write: undefined,
        },
      ],
    ])
  })

  // The effort variants of one model are billed alike, so a breakpoint set on one must be set on them all
  test("gives every entry for one model code the same price breakpoint", () => {
    const breakpoints = new Map<string, LlmModelDetail["price_breakpoint"]>()

    for (const detail of LLM_MODEL_DETAILS as ReadonlyArray<LlmModelDetail>) {
      const key = `${first_route(detail).llm_api_code}:${first_route(detail).llm_model_code}`

      if (!breakpoints.has(key)) {
        breakpoints.set(key, detail.price_breakpoint)
      }

      expect([key, detail.price_breakpoint]).toEqual([key, breakpoints.get(key)])
    }
  })

  test("carries the v4.3.2 intelligence index", () => {
    const details = llm_model_get_details({
      llm_model_names: [
        "claude-haiku-5.5-high",
        "claude-opus-5.5-high",
        "gpt-6-astra-high",
        "ling-3.1-flash@novita",
        "mimo-v2.6-flash",
        "qwen3.8-flash@alibaba",
      ],
    })

    // The details come back in catalogue order rather than the order requested
    expect(details.map((detail) => detail.aaii_4_3_2)).toEqual([43, 58, 53, undefined, 38, 40])
  })

  test("carries the v5.0.1 intelligence index, unscored where Artificial Analysis gives none", () => {
    const details = llm_model_get_details({
      llm_model_names: ["claude-fable-5.2-high", "deepseek-v4.1-flash-1017", "gpt-5.6-sol-high", "gpt-5.6-terra-high"],
    })

    // Artificial Analysis gives GPT-5.6 Sol no v5.0.1 score, while it does score GPT-5.6 Terra
    expect(details.map((detail) => [detail.aaii_4_3_2, detail.aaii_5_0_1])).toEqual([
      [undefined, 65],
      [undefined, 33],
      [47, undefined],
      [42, 32],
    ])
  })

  test("adds GPT-6.1 Terra at its default effort and none, and three single-provider successors", () => {
    const names = LLM_MODEL_DETAILS.map((detail) => detail.llm_model_name)

    expect(names.filter((name) => name.startsWith("gpt-6.1-terra-"))).toEqual([
      "gpt-6.1-terra-high",
      "gpt-6.1-terra-none",
    ])

    const details = llm_model_get_details({
      llm_model_names: ["gpt-6.1-terra-none", "kimi-k3.1-pro@moonshot", "ling-3.1-flash@novita", "minimax-m3.1-flash"],
    })

    expect(
      details.map((detail) => [
        first_route(detail).llm_model_code,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.aaii_5_0_1,
        detail.default_reasoning,
        first_route(detail).provider_options,
      ]),
    ).toEqual([
      ["gpt-6.1-terra", 100, 500, 5, 51, false, {openai: {reasoningEffort: "none"}}],
      ["moonshotai/kimi-k3.1-pro", 200, 1000, 20, 46, true, {openrouter: {provider: {only: ["moonshotai"]}}}],
      ["inclusionai/ling-3.1-flash", 30, 90, 6, 30, true, {openrouter: {provider: {only: ["novita"]}}}],
      ["minimax/minimax-m3.1-flash", 7.5, 30, 0.75, 29, true, {openrouter: {provider: {only: ["minimax"]}}}],
    ])
  })

  test("prices Haiku 5.5 at its short-prompt rate and offers a non-reasoning variant", () => {
    const details = llm_model_get_details({
      llm_model_names: ["claude-haiku-5.5-high", "claude-haiku-5.5-none"],
    })

    for (const detail of details) {
      expect([
        first_route(detail).llm_model_code,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.cents_cache_write,
        detail.aaii_4_3_2,
        detail.chars_per_token,
      ]).toEqual(["claude-haiku-5-5", 10, 50, 1, 20, 43, 2.3])
    }

    expect(details.map((detail) => detail.default_reasoning)).toEqual([true, false])
  })

  // The effort variants of one model share its tokenizer, so a figure set on one must be set on them all
  test("gives every entry for one model code the same chars-per-token figure", () => {
    const figures = new Map<string, number | undefined>()

    for (const detail of LLM_MODEL_DETAILS as ReadonlyArray<LlmModelDetail>) {
      const key = `${first_route(detail).llm_api_code}:${first_route(detail).llm_model_code}`

      if (!figures.has(key)) {
        figures.set(key, detail.chars_per_token)
      }

      expect([key, detail.chars_per_token]).toEqual([key, figures.get(key)])
    }
  })

  test("prices Sonnet 5.5 and GPT-6.1 Sol at their vendors’ list rates", () => {
    const details = llm_model_get_details({llm_model_names: ["claude-sonnet-5.5-high", "gpt-6.1-sol-high"]})

    expect(
      details.map((detail) => [
        first_route(detail).llm_model_code,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.cents_cache_write,
        detail.aaii_4_3_2,
      ]),
    ).toEqual([
      ["claude-sonnet-5-5", 200, 1000, 10, 400, 56],
      ["gpt-6.1-sol", 200, 1000, 10, 250, 52],
    ])
  })

  test("offers no non-reasoning variant of Sonnet 5.5 or GPT-6.1 Sol", () => {
    const names = LLM_MODEL_DETAILS.map((detail) => detail.llm_model_name)

    expect(names.filter((name) => name.startsWith("claude-sonnet-5.5-"))).toEqual(["claude-sonnet-5.5-high"])
    expect(names.filter((name) => name.startsWith("gpt-6.1-sol-"))).toEqual(["gpt-6.1-sol-high"])
  })

  // A model is catalogued at ‘high’ effort whatever its provider’s default, plus ‘none’ where the
  // provider can turn reasoning off, and every such entry names the effort it sends rather than
  // relying on the provider’s default. Each route sends it in its own provider’s form, so a
  // fallback must send the same effort as the route it stands in for
  test("names each effort entry after the effort it sends, at high and none only", () => {
    const efforts = new Map<string, Array<string>>()

    for (const detail of LLM_MODEL_DETAILS as ReadonlyArray<LlmModelDetail>) {
      const sent = route_effort(first_route(detail))

      for (const route of detail.routes) {
        expect([detail.llm_model_name, route.llm_api_code, route_effort(route)]).toEqual([
          detail.llm_model_name,
          route.llm_api_code,
          sent,
        ])
      }

      if (sent === undefined) {
        continue
      }

      expect([detail.llm_model_name, detail.llm_model_name.endsWith(`-${sent}`)]).toEqual([detail.llm_model_name, true])

      const list = efforts.get(first_route(detail).llm_model_code) ?? []
      list.push(sent)
      efforts.set(first_route(detail).llm_model_code, list)
    }

    for (const [code, list] of efforts) {
      const others = list.filter((effort) => effort !== "none")
      expect([code, others]).toEqual([code, ["high"]])
    }
  })

  test("prices GPT-6 Luna at OpenAI’s permanent rate", () => {
    const details = llm_model_get_details({llm_model_names: ["gpt-6-luna-none"]})

    expect(
      details.map((detail) => [
        first_route(detail).llm_model_code,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.cents_cache_write,
        detail.aaii_4_3_2,
      ]),
    ).toEqual([["gpt-6-luna", 10, 50, 1, 12.5, 37]])

    // Unlike Astra and GPT-6.1 Sol, Luna accepts ‘none’, so it has a non-reasoning variant
    expect(details.map((detail) => detail.default_reasoning)).toEqual([false])
  })

  test("routes every Gemini entry to Google first, then to OpenRouter pinned to Google AI Studio", () => {
    const gemini = LLM_MODEL_DETAILS.filter((detail) => detail.llm_model_name.startsWith("gemini-"))

    expect(gemini.map((detail) => detail.llm_model_name)).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-4-carbon",
      "gemini-4-hydrogen",
      "gemini-4-neon",
    ])

    for (const detail of gemini) {
      expect(detail.routes).toEqual([
        {llm_api_code: "google", llm_model_code: detail.llm_model_name, provider_options: undefined},
        {
          llm_api_code: "openrouter",
          llm_model_code: `google/${detail.llm_model_name}`,
          provider_options: {openrouter: {provider: {only: ["google-ai-studio"]}}},
        },
      ])
    }
  })

  test("prices Gemini 4 Carbon at its standard rate, and Hydrogen and Neon at their list rates", () => {
    const details = llm_model_get_details({
      llm_model_names: ["gemini-4-carbon", "gemini-4-hydrogen", "gemini-4-neon"],
    })

    expect(
      details.map((detail) => [
        first_route(detail).llm_model_code,
        detail.max_output_tokens,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.cents_cache_write,
        detail.aaii_5_0_1,
        detail.chars_per_token,
      ]),
    ).toEqual([
      ["gemini-4-carbon", 32_000, 400, 2000, 20, undefined, 60, 2.9],
      ["gemini-4-hydrogen", 64_000, 150, 750, 7.5, undefined, 54, 2.9],
      ["gemini-4-neon", 64_000, 300, 1500, 15, undefined, 61, 2.9],
    ])
  })

  test("prices GPT-6.2 at OpenAI’s rates and Hy4 at Tencent’s list rates", () => {
    const details = llm_model_get_details({
      llm_model_names: ["gpt-6.2-astra-high", "gpt-6.2-sol-high", "hy4-flash@tencent", "hy4-high", "hy4-none"],
    })

    expect(
      details.map((detail) => [
        detail.llm_model_name,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.price_breakpoint?.cents_input,
        detail.aaii_5_0_1,
        detail.default_reasoning,
        first_route(detail).provider_options,
      ]),
    ).toEqual([
      ["gpt-6.2-astra-high", 800, 4000, 40, 1600, 62, true, {openai: {reasoningEffort: "high"}}],
      ["gpt-6.2-sol-high", 200, 1000, 10, 400, 57, true, {openai: {reasoningEffort: "high"}}],
      ["hy4-flash@tencent", 7, 28.1, 0.3, undefined, undefined, true, {openrouter: {provider: {only: ["tencent"]}}}],
      [
        "hy4-high",
        83.4,
        250.1,
        4.2,
        undefined,
        35,
        true,
        {openrouter: {provider: {only: ["tencent"]}, reasoning: {effort: "high"}}},
      ],
      [
        "hy4-none",
        83.4,
        250.1,
        4.2,
        undefined,
        35,
        false,
        {openrouter: {provider: {only: ["tencent"]}, reasoning: {effort: "none"}}},
      ],
    ])
  })

  test("prices Qwen 4 Max at Alibaba’s rate with no cache write price", () => {
    const details = llm_model_get_details({llm_model_names: ["qwen4-max@alibaba"]})

    expect(
      details.map((detail) => [
        first_route(detail).llm_model_code,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.cents_cache_write,
        detail.aaii_5_0_1,
        detail.chars_per_token,
        first_route(detail).provider_options,
      ]),
    ).toEqual([
      ["qwen/qwen4-max", 142.5, 427.5, 7.125, undefined, 43, 2.9, {openrouter: {provider: {only: ["alibaba"]}}}],
    ])
  })

  test("prices Muse Ember at Meta’s rate with the Muse Wonder output cap", () => {
    const details = llm_model_get_details({llm_model_names: ["muse-ember"]})

    expect(
      details.map((detail) => [
        first_route(detail).llm_model_code,
        detail.max_output_tokens,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.aaii_5_0_1,
        detail.chars_per_token,
        first_route(detail).provider_options,
      ]),
    ).toEqual([["meta/muse-ember", 128_000, 10, 50, 0.4, 36, 3.2, {openrouter: {provider: {only: ["meta"]}}}]])
  })

  test("prices Mistral Large 4 at its general-availability rates and Muse Wonder at its list rates", () => {
    const details = llm_model_get_details({llm_model_names: ["mistral-large-4", "muse-wonder"]})

    expect(
      details.map((detail) => [
        first_route(detail).llm_model_code,
        detail.context_window_input,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.aaii_4_3_2,
        detail.chars_per_token,
        first_route(detail).provider_options,
      ]),
    ).toEqual([
      ["mistralai/mistral-large-4-0", 500_000, 70, 210, 7, 38, 3.4, {openrouter: {provider: {only: ["mistral"]}}}],
      ["meta/muse-wonder", 1_000_000, 400, 2000, 20, 52, 3.4, {openrouter: {provider: {only: ["meta"]}}}],
    ])
  })

  test("names DeepSeek V4.1 Flash for its 1017 snapshot, still unscored", () => {
    const details = llm_model_get_details({llm_model_names: ["deepseek-v4.1-flash-1017"]})

    expect(
      details.map((detail) => [
        first_route(detail).llm_model_code,
        detail.cents_input,
        detail.cents_output,
        detail.cents_cache_read,
        detail.aaii_4_3_2,
      ]),
    ).toEqual([["deepseek-flash", 15, 60, 0.3, undefined]])
  })

  test("prices GPT-5.6 Sol at OpenAI’s list rate", () => {
    const details = llm_model_get_details({llm_model_names: ["gpt-5.6-sol-high", "gpt-5.6-sol-none"]})

    for (const detail of details) {
      expect([detail.cents_input, detail.cents_output]).toEqual([400, 2000])
    }
  })
})

class LlmModelTestAbort extends Error {}

const CHECK_KNOWN_DETAILS = llm_model_get_details({llm_model_names: ["deepseek-v4.1-flash-1017", "gpt-6-luna-none"]})

// Builds the call for expect to run, so that each test can assert on whether it throws
function check_known_call({llm_model_name, source}: {llm_model_name: string; source: string | undefined}): () => void {
  return () => {
    llm_model_check_known({llm_model_details: CHECK_KNOWN_DETAILS, llm_model_name, source})
  }
}

describe("llm_model_check_known", () => {
  let error: ReturnType<typeof spyOn>

  beforeAll(() => {
    error = spyOn(abort, "abort_with_error").mockImplementation(() => {
      throw new LlmModelTestAbort()
    })
  })

  afterAll(() => {
    error.mockRestore()
  })

  test("accepts a model the tool offers", () => {
    expect(check_known_call({llm_model_name: "gpt-6-luna-none", source: "/home/user/.tool.json5"})).not.toThrow()
  })

  test("names the source of an unknown model", () => {
    expect(check_known_call({llm_model_name: "gpt-4.1-mini", source: "/home/user/.tool.json5"})).toThrow(
      LlmModelTestAbort,
    )
    expect(error).toHaveBeenLastCalledWith("Unknown model ‘gpt-4.1-mini’ from ‘/home/user/.tool.json5’")
  })

  test("suggests the one offered model whose name extends an unknown one", () => {
    expect(check_known_call({llm_model_name: "deepseek-v4.1-flash", source: "TOOL_LLM_MODEL"})).toThrow(
      LlmModelTestAbort,
    )
    expect(error).toHaveBeenLastCalledWith(
      "Unknown model ‘deepseek-v4.1-flash’ from ‘TOOL_LLM_MODEL’ (did you mean ‘deepseek-v4.1-flash-1017’?)",
    )
  })

  test("reports an unknown model that has no source", () => {
    expect(check_known_call({llm_model_name: "unknown", source: undefined})).toThrow(LlmModelTestAbort)
    expect(error).toHaveBeenLastCalledWith("Unknown model ‘unknown’")
  })
})
