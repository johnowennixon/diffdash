import {char_smart_dash_to_hyphen} from "./lib_char_smart.js"
import {Duration} from "./lib_duration.js"
import {error_get_text} from "./lib_error.js"
import type {GitMessagePromptInputs, GitMessagePromptTruncations} from "./lib_git_message_prompt.js"
import {git_message_prompt_get_system, git_message_prompt_get_user_result} from "./lib_git_message_prompt.js"
import type {GitMessageRepairResult, GitMessageRepairs} from "./lib_git_message_repair.js"
import {git_message_repair} from "./lib_git_message_repair.js"
import {git_message_validate_get_result} from "./lib_git_message_validate.js"
import type {LlmChatGenerateTextOutputs, LlmChatGenerateTextResult} from "./lib_llm_chat.js"
import {llm_chat_generate_text} from "./lib_llm_chat.js"
import type {LlmConfig} from "./lib_llm_config.js"
import {
  llm_tokens_debug_usage,
  llm_tokens_estimate_characters_from_tokens,
  llm_tokens_estimate_tokens_from_characters,
} from "./lib_llm_tokens.js"

// Every model writes the message as plain text, even one whose catalogue entry offers structured JSON output.
// Structured output only guarantees well-formed JSON: when quoting code that holds a double quote, a model can close
// the string there instead of escaping it, which cuts the bullet short and spills the rest into further entries, and
// it can return an empty list of sentences, which the schema accepts. In October 2026, five such models passed 561 of
// 561 attempts as plain text, while the same prompt in structured form failed GPT-5 mini on 11 of 18 attempts at
// three commits that quote code.
const GIT_MESSAGE_GENERATE_HAS_STRUCTURED_JSON = false

// Assume the prompt could tokenise up to this many times denser than the measured average. Budgeting the
// context window against that worst case keeps the input within the window even for unusually dense content.
const PROMPT_TRUNCATION_FUDGE = 2

export function git_message_build_prompts({
  llm_config,
  inputs,
}: {
  llm_config: LlmConfig
  inputs: GitMessagePromptInputs
}): {
  system_prompt: string
  user_prompt: string
  truncations: GitMessagePromptTruncations
} {
  const {effective_context_window_input} = llm_config
  const has_structured_json = GIT_MESSAGE_GENERATE_HAS_STRUCTURED_JSON

  const system_prompt = git_message_prompt_get_system({has_structured_json, inputs})

  // Reserve room for the system prompt (over-counted) and the response, then truncate the user prompt to a
  // char budget that is under-counted, so even worst-case tokenisation stays within the context window.
  const system_tokens =
    llm_tokens_estimate_tokens_from_characters({llm_config, characters: system_prompt.length}) * PROMPT_TRUNCATION_FUDGE

  const available_tokens = effective_context_window_input - system_tokens - 1000

  const user_length = Math.floor(
    llm_tokens_estimate_characters_from_tokens({llm_config, tokens: available_tokens}) / PROMPT_TRUNCATION_FUDGE,
  )

  const {user_prompt, truncations} = git_message_prompt_get_user_result({
    has_structured_json,
    inputs,
    max_length: user_length,
  })

  return {system_prompt, user_prompt, truncations}
}

// Generated messages are bounded by the prompt rules (one summary plus a few short bullets), so output
// size is roughly constant per commit regardless of diff size. This is the typical body length (excluding
// the footer) seen on real runs; it is converted to tokens using the model ratio for display.
export const GIT_MESSAGE_ESTIMATED_OUTPUT_CHARACTERS = 446

// The time to generate one message, measured one at a time. Short runs took approx 2 to 3 seconds each, but a full
// run of 429 messages with DeepSeek V4.1 Flash averaged approx 3.5 including its retries, so 4 is used
export const GIT_MESSAGE_ESTIMATED_SECONDS = 4

// The character length of the prompt that would be (or was) sent for these inputs. This is exact, not an
// estimate: it drives both the projected input and the actual input characters reported in the summary.
export function git_message_input_characters({
  llm_config,
  inputs,
}: {
  llm_config: LlmConfig
  inputs: GitMessagePromptInputs
}): number {
  const {system_prompt, user_prompt} = git_message_build_prompts({llm_config, inputs})

  return system_prompt.length + user_prompt.length
}

// Models sometimes emit non-breaking hyphens, en-dashes or em-dashes; normalise them to plain hyphens
// so the committed message uses ordinary ASCII punctuation. Then repair the layout faults that lose nothing,
// before any caller validates the message
function git_message_generate_normalize(generated_text: string): GitMessageRepairResult {
  return git_message_repair(char_smart_dash_to_hyphen(generated_text))
}

// The outputs of a generation, with the repairs made to the message so a caller can report them
export type GitMessageGenerateOutputs = LlmChatGenerateTextOutputs & {
  repairs: GitMessageRepairs
}

// A message is a few hundred characters, so a model that does not reason needs only a small output allowance. A model
// that reasons spends output tokens on its reasoning too, so it gets more, 8,192 being the most some models allow.
// A provider that counts a request’s maximum output tokens against its rate limit, as OpenAI does, then charges a
// model that does not reason far less for each request.
export const GIT_MESSAGE_MAX_OUTPUT_TOKENS_REASONING = 8192
export const GIT_MESSAGE_MAX_OUTPUT_TOKENS_NON_REASONING = 2048

export function git_message_max_output_tokens(llm_config: LlmConfig): number {
  return llm_config.llm_model_detail.default_reasoning
    ? GIT_MESSAGE_MAX_OUTPUT_TOKENS_REASONING
    : GIT_MESSAGE_MAX_OUTPUT_TOKENS_NON_REASONING
}

async function git_message_generate_outputs({
  llm_config,
  system_prompt,
  user_prompt,
}: {
  llm_config: LlmConfig
  system_prompt: string
  user_prompt: string
}): Promise<GitMessageGenerateOutputs> {
  const max_output_tokens = git_message_max_output_tokens(llm_config)

  llm_tokens_debug_usage({name: "Inputs", llm_config, text: system_prompt + user_prompt})

  const outputs = await llm_chat_generate_text({llm_config, system_prompt, user_prompt, max_output_tokens})

  llm_tokens_debug_usage({name: "Outputs", llm_config, text: outputs.generated_text})

  const {git_message: generated_text, repairs} = git_message_generate_normalize(outputs.generated_text)

  return {...outputs, generated_text, repairs}
}

export type GitMessageGenerateResult =
  | (Extract<LlmChatGenerateTextResult, {error_text: null}> & {outputs: GitMessageGenerateOutputs})
  | Extract<LlmChatGenerateTextResult, {outputs: null}>

export async function git_message_generate_result({
  llm_config,
  system_prompt,
  user_prompt,
}: {
  llm_config: LlmConfig
  system_prompt: string
  user_prompt: string
}): Promise<GitMessageGenerateResult> {
  const duration = new Duration()
  duration.start()

  try {
    const outputs = await git_message_generate_outputs({llm_config, system_prompt, user_prompt})

    duration.stop()
    const seconds = duration.seconds_rounded()

    return {llm_config, seconds, error_text: null, outputs}
  } catch (error) {
    duration.stop()
    const seconds = duration.seconds_rounded()

    const error_text = error_get_text(error)
    return {llm_config, seconds, error_text, outputs: null}
  }
}

// A first attempt that generated a message which then failed validation
export type GitMessageGenerateRejected = {
  outputs: GitMessageGenerateOutputs
  reason: string
}

export type GitMessageGenerateRetried = {
  result: GitMessageGenerateResult
  rejections: Array<GitMessageGenerateRejected>
}

// How many more times to generate after a message fails validation, before handing the last attempt to the caller
export const GIT_MESSAGE_GENERATE_RETRIES = 2

// Generate again when a message fails validation, since a model that breaks the format usually keeps to it on a later
// attempt. API errors are not retried here, as the AI SDK already retries the transient ones. The rejected attempts
// are returned, in order, so a caller can announce each retry and count the usage it spent.
export async function git_message_generate_retried({
  llm_config,
  system_prompt,
  user_prompt,
}: {
  llm_config: LlmConfig
  system_prompt: string
  user_prompt: string
}): Promise<GitMessageGenerateRetried> {
  const rejections: Array<GitMessageGenerateRejected> = []

  for (;;) {
    const result = await git_message_generate_result({llm_config, system_prompt, user_prompt})

    if (result.error_text !== null || rejections.length === GIT_MESSAGE_GENERATE_RETRIES) {
      return {result, rejections}
    }

    const {outputs} = result

    const validation_result = git_message_validate_get_result(outputs.generated_text)

    if (validation_result.valid) {
      return {result, rejections}
    }

    rejections.push({outputs, reason: validation_result.reason})
  }
}
