import {afterAll, beforeAll, describe, expect, spyOn, test} from "#test-harness"

import {ansi_bold, ansi_strip} from "../src/lib_ansi.js"
import {LF} from "../src/lib_char_control.js"
import {EMPTY} from "../src/lib_char_empty.js"
import type {LlmApiCode} from "../src/lib_llm_api.js"
import type {LlmListLoaded} from "../src/lib_llm_list.js"
import {
  llm_list_coding_cents,
  llm_list_context_text,
  llm_list_dollars_text,
  llm_list_dollars_text_fine,
  llm_list_filter_text,
  llm_list_keyed_apis,
  llm_list_loaded_cents,
  llm_list_models,
  llm_list_routes_text,
  llm_list_sort_aaii,
  llm_list_sort_coding,
} from "../src/lib_llm_list.js"
import type {LlmModelDetail, LlmModelRoute} from "../src/lib_llm_model.js"
import * as stdio from "../src/lib_stdio_write.js"
import * as tell from "../src/lib_tell.js"

const detail: LlmModelDetail = {
  llm_model_name: "test-model",
  routes: [{llm_api_code: "openai", llm_model_code: "test-model", provider_options: undefined}],
  context_window_input: 128_000,
  max_output_tokens: 16_000,
  cents_input: 100,
  cents_output: 400,
  cents_cache_read: 100,
  cents_cache_write: undefined,
  price_breakpoint: undefined,
  aaii_4_3_2: 30,
  aaii_5_0_1: 20,
  default_reasoning: false,
  has_structured_json: true,
  recommended_temperature: undefined,
}

describe("llm_list_coding_cents", () => {
  test("weights all four token prices when both cache prices are known", () => {
    // Opus 5 in dollars: 0.5 × 0.9685 + 10 × 0.0152 + 25 × 0.0029 + 5 × 0.0134 = 0.77575
    const opus: LlmModelDetail = {
      ...detail,
      cents_input: 500,
      cents_output: 2500,
      cents_cache_read: 50,
      cents_cache_write: 1000,
    }

    expect(llm_list_coding_cents(opus)).toBeCloseTo(77.575, 6)
  })

  test("falls back to the input price for an undefined cache write, as the formula does", () => {
    // 100 × 0.9685 (read) + 100 × 0.0152 (write falls back to input) + 400 × 0.0029 + 100 × 0.0134
    expect(llm_list_coding_cents(detail)).toBeCloseTo(100.87, 6)
    expect(llm_list_coding_cents({...detail, cents_cache_read: 10})).toBeCloseTo(13.705, 6)
  })

  test("weights the token mix so the four shares sum to one", () => {
    // A model charging the same for all four token kinds must price at that figure, which it
    // only does while the weights are a distribution. This catches a mistyped weight that the
    // worked examples above would still accept
    const flat: LlmModelDetail = {
      ...detail,
      cents_input: 300,
      cents_output: 300,
      cents_cache_read: 300,
      cents_cache_write: 300,
    }

    expect(llm_list_coding_cents(flat)).toBeCloseTo(300, 6)
  })

  const price_breakpoint = {
    input_tokens: 32_000,
    cents_input: 200,
    cents_output: 800,
    cents_cache_read: 200,
    cents_cache_write: undefined,
  }

  test("blends in a breakpoint’s rates for the part of a session past it", () => {
    // The breakpoint is a quarter of the 128,000 window, so 75% of requests pass it and, weighted
    // by size, 93.75% of cache reads. Read: 100 × 0.0625 + 200 × 0.9375 = 193.75. Write, which
    // falls back to input on both sides, and input: 100 × 0.25 + 200 × 0.75 = 175. Output:
    // 400 × 0.25 + 800 × 0.75 = 700. So 193.75 × 0.9685 + 175 × 0.0152 + 700 × 0.0029 + 175 × 0.0134
    expect(llm_list_coding_cents({...detail, price_breakpoint})).toBeCloseTo(194.681875, 6)
  })

  test("ignores a breakpoint at or beyond the context window, which no request can pass", () => {
    const beyond = {...price_breakpoint, input_tokens: 128_000}

    expect(llm_list_coding_cents({...detail, price_breakpoint: beyond})).toBeCloseTo(100.87, 6)
  })
})

describe("llm_list_context_text", () => {
  test("says the window the way people do", () => {
    expect(llm_list_context_text(1_000_000)).toBe("1M")
    expect(llm_list_context_text(500_000)).toBe("500K")
    expect(llm_list_context_text(128_000)).toBe("128K")
    expect(llm_list_context_text(260_000)).toBe("260K")
  })
})

describe("llm_list_dollars_text", () => {
  test("shows cents per million as dollars to two places, or three for the fine form", () => {
    expect(llm_list_dollars_text(73)).toBe("$0.73")
    expect(llm_list_dollars_text(1000)).toBe("$10.00")
    expect(llm_list_dollars_text(0.3)).toBe("$0.00")
    expect(llm_list_dollars_text_fine(0.3)).toBe("$0.003")
    expect(llm_list_dollars_text_fine(73)).toBe("$0.730")
  })
})

// The first line of a rendered table that contains the given text, without its colour codes, so
// that character positions line up between the heading and a row
function list_line(table: string, text: string): string {
  return ansi_strip(table.split(LF).find((line) => line.includes(text)) ?? EMPTY)
}

describe("llm_list_models", () => {
  let write: ReturnType<typeof spyOn>
  let info: ReturnType<typeof spyOn>
  let warning: ReturnType<typeof spyOn>

  // The fixture’s one route is OpenAI, so setting its key keeps the listing away from the credential store
  let saved_api_key: string | undefined

  beforeAll(() => {
    write = spyOn(stdio, "stdio_write_stdout_linefeed").mockImplementation(tell.tell_nowhere)
    info = spyOn(tell, "tell_info").mockImplementation(tell.tell_nowhere)
    warning = spyOn(tell, "tell_warning").mockImplementation(tell.tell_nowhere)
    saved_api_key = process.env["OPENAI_API_KEY"]
    process.env["OPENAI_API_KEY"] = "test-key"
  })

  afterAll(() => {
    write.mockRestore()
    info.mockRestore()
    warning.mockRestore()

    if (saved_api_key === undefined) {
      delete process.env["OPENAI_API_KEY"]
    } else {
      process.env["OPENAI_API_KEY"] = saved_api_key
    }
  })

  const workload: LlmListLoaded = {heading: "WORKLOAD", cents: () => 1234}

  function render({model, loaded}: {model: LlmModelDetail; loaded: LlmListLoaded | undefined}): string {
    write.mockClear()
    info.mockClear()
    llm_list_models({llm_model_details: [model], loaded})
    return String(write.mock.calls[0]?.[0])
  }

  function notes(): string {
    return info.mock.calls.map((call: Array<unknown>) => String(call[0])).join(" ")
  }

  test("shows the cache read price in tenths of a cent", () => {
    const table = render({model: {...detail, cents_cache_read: 0.7}, loaded: undefined})
    expect(table).toContain("$0.007")
    expect(table).not.toContain("$0.01 ")
  })

  test("heads the loaded column with the caller’s name and fills it from the caller’s function", () => {
    const table = render({model: detail, loaded: workload})
    expect(table).toContain("WORKLOAD")
    expect(table).toContain("$12.34")
    expect(table).toContain("CODING")
    expect(table).not.toContain("BLEND")
    expect(table).not.toContain("TOKEN")
    expect(notes()).toContain("WORKLOAD is the cost of a million input tokens")
  })

  test("shows a price breakpoint as its token count, and a dash for a model without one", () => {
    const price_breakpoint = {
      input_tokens: 272_000,
      cents_input: 200,
      cents_output: 600,
      cents_cache_read: 20,
      cents_cache_write: undefined,
    }

    expect(render({model: {...detail, price_breakpoint}, loaded: undefined})).toContain(" 272000 ")
    expect(notes()).toContain("over BREAKPOINT tokens pays higher prices")

    const table = render({model: detail, loaded: undefined})
    const column = list_line(table, "NAME").indexOf("BREAKPOINT") + "BREAKPOINT".length - 1

    expect(list_line(table, "test-model").charAt(column)).toBe("-")
  })

  test("puts reasoning and the score after the context, and the loaded column last", () => {
    const table = render({model: detail, loaded: workload})
    const heading_line = table.split(LF).find((line) => line.includes("NAME")) ?? EMPTY
    const order = [
      "NAME",
      "API",
      "CONTEXT",
      "BREAKPOINT",
      "REASONING",
      "AAII",
      "INPUT",
      "OUTPUT",
      "READ",
      "CODING",
      "WORKLOAD",
    ]
    const positions = order.map((heading) => heading_line.indexOf(heading))

    expect(positions.every((position) => position >= 0)).toBe(true)
    expect(positions).toEqual(positions.toSorted((a, b) => a - b))
  })

  test("shows the v5.0.1 intelligence index in the AAII column, and a dash for an unscored model", () => {
    const scored = list_line(
      render({model: {...detail, aaii_4_3_2: 44, aaii_5_0_1: 37}, loaded: undefined}),
      "test-model",
    )
    expect(scored).toContain(" 37 ")
    expect(scored).not.toContain(" 44 ")
    expect(notes()).toContain("Intelligence Index, version 5.0.1.")

    const table = render({model: {...detail, aaii_4_3_2: 44, aaii_5_0_1: undefined}, loaded: undefined})
    const column = list_line(table, "NAME").indexOf("AAII") + "AAII".length - 1

    expect(list_line(table, "test-model").charAt(column)).toBe("-")
  })

  test("shows the route used here in bold, and explains the bold in a note", () => {
    const table = render({model: detail, loaded: undefined})
    expect(table).toContain(ansi_bold("openai"))
    expect(notes()).toContain("with the one used here in bold")
  })

  test("leaves out the loaded column and its note when there is no workload", () => {
    const table = render({model: detail, loaded: undefined})
    expect(table).not.toContain("WORKLOAD")
    expect(table).not.toContain("$12.34")
    expect(table).toContain("CODING")
    expect(notes()).not.toContain("is the cost of a million input tokens")
    expect(notes()).toContain("CODING weights the prices")
  })

  test("counts the models in the singular for one and the plural otherwise", () => {
    render({model: detail, loaded: undefined})
    expect(notes()).toContain("This is a total of 1 model.")

    info.mockClear()
    llm_list_models({llm_model_details: [detail, detail], loaded: undefined})
    expect(notes()).toContain("This is a total of 2 models.")

    info.mockClear()
    llm_list_models({llm_model_details: [], loaded: undefined})
    expect(notes()).toContain("This is a total of 0 models.")
  })
})

describe("llm_list_loaded_cents", () => {
  test("adds the output price scaled by the output tokens per input token, with no divisor", () => {
    expect(llm_list_loaded_cents({detail, output_per_input: 1 / 4})).toBe(200)
    expect(llm_list_loaded_cents({detail, output_per_input: 5})).toBe(2100)
  })

  test("gives the input price when nothing comes back", () => {
    expect(llm_list_loaded_cents({detail, output_per_input: 0})).toBe(100)
  })
})

function named(llm_model_name: string, overrides: Partial<LlmModelDetail>): LlmModelDetail {
  return {...detail, llm_model_name, ...overrides}
}

function names(llm_model_details: Array<LlmModelDetail>): Array<string> {
  return llm_model_details.map((model) => model.llm_model_name)
}

describe("llm_list_sort_coding", () => {
  test("puts the cheapest coding price first and keeps ties in their original order", () => {
    const models = [
      named("dear", {cents_cache_read: 300}),
      named("cheap-a", {cents_cache_read: 10}),
      named("middling", {cents_cache_read: 100}),
      named("cheap-b", {cents_cache_read: 10}),
    ]

    expect(names(llm_list_sort_coding(models))).toEqual(["cheap-a", "cheap-b", "middling", "dear"])
    expect(names(models)).toEqual(["dear", "cheap-a", "middling", "cheap-b"])
  })
})

describe("llm_list_sort_aaii", () => {
  test("puts the highest score first, unscored models last, and keeps ties in their original order", () => {
    const models = [
      named("unscored", {aaii_5_0_1: undefined}),
      named("low", {aaii_5_0_1: 10}),
      named("high-a", {aaii_5_0_1: 50}),
      named("zero", {aaii_5_0_1: 0}),
      named("high-b", {aaii_5_0_1: 50}),
    ]

    expect(names(llm_list_sort_aaii(models))).toEqual(["high-a", "high-b", "low", "zero", "unscored"])
    expect(names(models)).toEqual(["unscored", "low", "high-a", "zero", "high-b"])
  })
})

function routed(...llm_api_codes: Array<LlmApiCode>): Array<LlmModelRoute> {
  return llm_api_codes.map((llm_api_code) => ({llm_api_code, llm_model_code: "code", provider_options: undefined}))
}

describe("llm_list_filter_text", () => {
  const models = [
    named("claude-opus", {routes: routed("anthropic")}),
    named("gpt-mini", {routes: routed("openai")}),
    named("kimi-pro", {routes: routed("openrouter")}),
    named("deep-flash", {routes: routed("deepseek", "openrouter")}),
  ]

  test("matches the model name case-insensitively", () => {
    expect(names(llm_list_filter_text({llm_model_details: models, text: "OPUS"}))).toEqual(["claude-opus"])
  })

  test("matches the API code case-insensitively and keeps catalogue order", () => {
    expect(names(llm_list_filter_text({llm_model_details: models, text: "Open"}))).toEqual([
      "gpt-mini",
      "kimi-pro",
      "deep-flash",
    ])
  })

  test("matches the API code of a route that is not the first", () => {
    expect(names(llm_list_filter_text({llm_model_details: models, text: "openrouter"}))).toEqual([
      "kimi-pro",
      "deep-flash",
    ])
  })

  test("returns nothing when no name or API code contains the text", () => {
    expect(llm_list_filter_text({llm_model_details: models, text: "gemini"})).toEqual([])
  })
})

describe("llm_list_routes_text", () => {
  const two_routes = {...detail, routes: routed("deepseek", "openrouter")}

  test("lists every route’s API code in the order they are tried", () => {
    const text = llm_list_routes_text({detail: two_routes, keyed_apis: new Set()})
    expect(text).toBe("deepseek, openrouter")
  })

  test("puts the first route with a key in bold", () => {
    const both = llm_list_routes_text({detail: two_routes, keyed_apis: new Set(["deepseek", "openrouter"])})
    expect(both).toBe(`${ansi_bold("deepseek")}, openrouter`)

    const fallback = llm_list_routes_text({detail: two_routes, keyed_apis: new Set(["openrouter"])})
    expect(fallback).toBe(`deepseek, ${ansi_bold("openrouter")}`)
  })

  test("shows a single route on its own", () => {
    expect(llm_list_routes_text({detail, keyed_apis: new Set(["openai"])})).toBe(ansi_bold("openai"))
  })
})

describe("llm_list_keyed_apis", () => {
  const TEST_KEYS: Record<string, string> = {DEEPSEEK_API_KEY: "", OPENROUTER_API_KEY: "test-key"}
  const saved_keys = new Map<string, string | undefined>()

  beforeAll(() => {
    for (const [name, value] of Object.entries(TEST_KEYS)) {
      saved_keys.set(name, process.env[name])
      process.env[name] = value
    }
  })

  afterAll(() => {
    for (const [name, value] of saved_keys) {
      if (value === undefined) {
        delete process.env[name]
      } else {
        process.env[name] = value
      }
    }
  })

  // An empty value counts as a missing key
  test("holds the APIs named by any route whose key is present", () => {
    const keyed = llm_list_keyed_apis([named("deep-flash", {routes: routed("deepseek", "openrouter")})])
    expect([...keyed]).toEqual(["openrouter"])
  })
})
