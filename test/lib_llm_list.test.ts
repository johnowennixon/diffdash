import {afterAll, beforeAll, describe, expect, spyOn, test} from "#test-harness"

import {ansi_strip} from "../src/lib_ansi.js"
import {LF} from "../src/lib_char_control.js"
import {EMPTY} from "../src/lib_char_empty.js"
import type {LlmListLoaded} from "../src/lib_llm_list.js"
import {
  llm_list_coding_cents,
  llm_list_context_text,
  llm_list_dollars_text,
  llm_list_dollars_text_fine,
  llm_list_filter_text,
  llm_list_loaded_cents,
  llm_list_models,
  llm_list_sort_aaii,
  llm_list_sort_coding,
} from "../src/lib_llm_list.js"
import type {LlmModelDetail} from "../src/lib_llm_model.js"
import * as stdio from "../src/lib_stdio_write.js"
import * as tell from "../src/lib_tell.js"

const detail: LlmModelDetail = {
  llm_model_name: "test-model",
  llm_model_code: "test-model",
  llm_api_code: "openai",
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
  provider_options: undefined,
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

  beforeAll(() => {
    write = spyOn(stdio, "stdio_write_stdout_linefeed").mockImplementation(tell.tell_nowhere)
    info = spyOn(tell, "tell_info").mockImplementation(tell.tell_nowhere)
    warning = spyOn(tell, "tell_warning").mockImplementation(tell.tell_nowhere)
  })

  afterAll(() => {
    write.mockRestore()
    info.mockRestore()
    warning.mockRestore()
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

describe("llm_list_filter_text", () => {
  const models = [
    named("claude-opus", {llm_api_code: "anthropic"}),
    named("gpt-mini", {llm_api_code: "openai"}),
    named("kimi-pro", {llm_api_code: "openrouter"}),
  ]

  test("matches the model name case-insensitively", () => {
    expect(names(llm_list_filter_text({llm_model_details: models, text: "OPUS"}))).toEqual(["claude-opus"])
  })

  test("matches the API code case-insensitively and keeps catalogue order", () => {
    expect(names(llm_list_filter_text({llm_model_details: models, text: "Open"}))).toEqual(["gpt-mini", "kimi-pro"])
  })

  test("returns nothing when no name or API code contains the text", () => {
    expect(llm_list_filter_text({llm_model_details: models, text: "gemini"})).toEqual([])
  })
})
