import {afterAll, beforeEach, describe, expect, spyOn, test} from "#test-harness"

import {
  GIT_MESSAGE_MAX_OUTPUT_TOKENS_NON_REASONING,
  GIT_MESSAGE_MAX_OUTPUT_TOKENS_REASONING,
  git_message_build_prompts,
  git_message_generate_retried,
  git_message_max_output_tokens,
} from "../src/lib_git_message_generate.js"
import {git_message_repair_none} from "../src/lib_git_message_repair.js"
import type {LlmChatGenerateTextOutputs} from "../src/lib_llm_chat.js"
import * as llm_chat from "../src/lib_llm_chat.js"
import type {LlmConfig} from "../src/lib_llm_config.js"
import * as tell from "../src/lib_tell.js"

const llm_config: LlmConfig = {
  llm_model_name: "plain-model",
  llm_model_detail: {
    llm_model_name: "plain-model",
    routes: [{llm_api_code: "deepseek", llm_model_code: "plain-model-1", provider_options: undefined}],
    context_window_input: 128_000,
    max_output_tokens: 16_384,
    cents_input: 100,
    cents_output: 400,
    cents_cache_read: 10,
    cents_cache_write: undefined,
    price_breakpoint: undefined,
    aaii_4_3_2: undefined,
    aaii_5_0_1: undefined,
    default_reasoning: false,
    has_structured_json: false,
    recommended_temperature: undefined,
  },
  llm_model_code: "plain-model-1",
  llm_api_code: "deepseek",
  llm_api_key: "test-key",
  provider_options: undefined,
  effective_context_window_input: 128_000,
}

const GOOD_MESSAGE = "Add a feature to the tool.\n\n- It does this.\n- It does that."

const BAD_MESSAGE = "Add a feature to the tool.\n\n- It does this.\nI am not certain this was wanted."

function make_outputs(generated_text: string): LlmChatGenerateTextOutputs {
  return {
    generated_text,
    reasoning_text: undefined,
    total_usage: {
      inputTokens: 100,
      inputTokenDetails: {noCacheTokens: 100, cacheReadTokens: 0, cacheWriteTokens: 0},
      outputTokens: 20,
      outputTokenDetails: {textTokens: 20, reasoningTokens: 0},
      totalTokens: 120,
    },
    provider_metadata: undefined,
  }
}

// Each call to the model takes the next reply from this queue; an Error reply is thrown instead
let replies: Array<string | Error> = []

const generate_spy = spyOn(llm_chat, "llm_chat_generate_text").mockImplementation(async () => {
  const reply = replies.shift()

  if (reply === undefined) {
    throw new Error("no reply queued")
  }

  if (reply instanceof Error) {
    throw reply
  }

  return make_outputs(reply)
})

beforeEach(() => {
  generate_spy.mockClear()
})

afterAll(() => {
  generate_spy.mockRestore()
})

async function run_retried(): ReturnType<typeof git_message_generate_retried> {
  return git_message_generate_retried({llm_config, system_prompt: "system", user_prompt: "user"})
}

describe("git_message_max_output_tokens", () => {
  const reasoning_config: LlmConfig = {
    ...llm_config,
    llm_model_detail: {...llm_config.llm_model_detail, default_reasoning: true},
  }

  test("gives a model that does not reason the small allowance", () => {
    expect(git_message_max_output_tokens(llm_config)).toBe(GIT_MESSAGE_MAX_OUTPUT_TOKENS_NON_REASONING)
  })

  test("gives a model that reasons the large allowance, for its reasoning as well as the message", () => {
    expect(git_message_max_output_tokens(reasoning_config)).toBe(GIT_MESSAGE_MAX_OUTPUT_TOKENS_REASONING)
    expect(GIT_MESSAGE_MAX_OUTPUT_TOKENS_REASONING).toBeGreaterThan(GIT_MESSAGE_MAX_OUTPUT_TOKENS_NON_REASONING)
  })

  test("passes the allowance to the model call", async () => {
    replies = [GOOD_MESSAGE, GOOD_MESSAGE]

    await run_retried()
    await git_message_generate_retried({llm_config: reasoning_config, system_prompt: "system", user_prompt: "user"})

    expect(generate_spy.mock.calls.map((call) => call[0].max_output_tokens)).toEqual([
      GIT_MESSAGE_MAX_OUTPUT_TOKENS_NON_REASONING,
      GIT_MESSAGE_MAX_OUTPUT_TOKENS_REASONING,
    ])
  })
})

describe("git_message_generate_retried", () => {
  test("calls the model once when the first message is valid", async () => {
    replies = [GOOD_MESSAGE]

    const {result, rejections} = await run_retried()

    expect(generate_spy).toHaveBeenCalledTimes(1)
    expect(rejections).toEqual([])
    expect(result.outputs?.generated_text).toBe(GOOD_MESSAGE)
  })

  test("repairs a message before judging it, so a repairable one is not retried", async () => {
    replies = ["Add a feature to the tool.\n\n- It does this.\n\n- It does that. It is wanted.\n"]

    const {result, rejections} = await run_retried()

    expect(generate_spy).toHaveBeenCalledTimes(1)
    expect(rejections).toEqual([])
    expect(result.outputs?.generated_text).toBe(
      "Add a feature to the tool.\n\n- It does this.\n- It does that.\n- It is wanted.",
    )
    expect(result.outputs?.repairs).toEqual({...git_message_repair_none(), blank_lines: 1, split_bullets: 1})
  })

  test("generates again when the first message fails validation, returning the rejected attempt", async () => {
    replies = [BAD_MESSAGE, GOOD_MESSAGE]

    const {result, rejections} = await run_retried()

    expect(generate_spy).toHaveBeenCalledTimes(2)
    expect(rejections.map((rejected) => rejected.reason)).toEqual(["line 4 is not a bullet"])
    expect(rejections[0]?.outputs.generated_text).toBe(BAD_MESSAGE)
    expect(result.outputs?.generated_text).toBe(GOOD_MESSAGE)
  })

  test("retries twice, so a third attempt can still succeed", async () => {
    replies = [BAD_MESSAGE, BAD_MESSAGE, GOOD_MESSAGE]

    const {result, rejections} = await run_retried()

    expect(generate_spy).toHaveBeenCalledTimes(3)
    expect(rejections).toHaveLength(2)
    expect(result.outputs?.generated_text).toBe(GOOD_MESSAGE)
  })

  test("retries only twice, leaving a third invalid message for the caller to reject", async () => {
    replies = [BAD_MESSAGE, BAD_MESSAGE, BAD_MESSAGE, GOOD_MESSAGE]

    const {result, rejections} = await run_retried()

    expect(generate_spy).toHaveBeenCalledTimes(3)
    expect(rejections).toHaveLength(2)
    expect(result.outputs?.generated_text).toBe(BAD_MESSAGE)
  })

  test("does not retry an API error", async () => {
    replies = [new Error("rate limited"), GOOD_MESSAGE]

    const {result, rejections} = await run_retried()

    expect(generate_spy).toHaveBeenCalledTimes(1)
    expect(rejections).toEqual([])
    expect(result.error_text).toContain("rate limited")
  })

  test("returns an API error on a retry together with the attempts already rejected", async () => {
    replies = [BAD_MESSAGE, new Error("rate limited"), GOOD_MESSAGE]

    const {result, rejections} = await run_retried()

    expect(generate_spy).toHaveBeenCalledTimes(2)
    expect(rejections).toHaveLength(1)
    expect(result.error_text).toContain("rate limited")
  })
})

describe("plain text for every model", () => {
  const structured_config: LlmConfig = {
    ...llm_config,
    llm_model_detail: {...llm_config.llm_model_detail, has_structured_json: true},
  }

  test("generates as plain text even when the model offers structured output", async () => {
    const object_spy = spyOn(llm_chat, "llm_chat_generate_object")
    replies = [GOOD_MESSAGE]

    const {result} = await git_message_generate_retried({
      llm_config: structured_config,
      system_prompt: "system",
      user_prompt: "user",
    })

    expect(generate_spy).toHaveBeenCalledTimes(1)
    expect(object_spy).not.toHaveBeenCalled()
    expect(result.outputs?.generated_text).toBe(GOOD_MESSAGE)
    object_spy.mockRestore()
  })

  test("asks for the plain-text layout even when the model offers structured output", () => {
    const inputs = {
      diffstat: "file.ts | 2 +-",
      diff: "-old\n+new",
      extra_prompts: undefined,
      language_name: "English",
      has_redactions: false,
    }

    const {system_prompt, user_prompt} = git_message_build_prompts({llm_config: structured_config, inputs})

    expect(system_prompt).toContain("Second line: completely blank")
    expect(system_prompt).not.toContain("summary_line:")
    expect(user_prompt).toContain("Second line: completely blank")
  })

  test("returns the truncations to the caller rather than telling them", () => {
    const inputs = {
      diffstat: "file.ts | 2 +-",
      diff: "-old\n+new",
      extra_prompts: undefined,
      language_name: "English",
      has_redactions: false,
    }

    // A window too small for even the system prompt leaves no room for either part
    const tiny_config: LlmConfig = {...llm_config, effective_context_window_input: 0}

    const warn = spyOn(tell, "tell_warning").mockImplementation(tell.tell_nowhere)

    const {user_prompt, truncations} = git_message_build_prompts({llm_config: tiny_config, inputs})

    expect(user_prompt).toContain("has been truncated")
    expect(truncations).toEqual({diffstat_truncated: true, diff_truncated: true})
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })
})
