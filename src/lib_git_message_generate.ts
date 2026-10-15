import {char_smart_dash_to_hyphen} from "./lib_char_smart.js"
import {Duration} from "./lib_duration.js"
import {error_get_text} from "./lib_error.js"
import type {GitMessagePromptInputs} from "./lib_git_message_prompt.js"
import {git_message_prompt_get_system, git_message_prompt_get_user} from "./lib_git_message_prompt.js"
import type {GitMessageRepairResult, GitMessageRepairs} from "./lib_git_message_repair.js"
import {git_message_repair} from "./lib_git_message_repair.js"
import {git_message_schema, git_message_schema_format} from "./lib_git_message_schema.js"
import {git_message_validate_get_result} from "./lib_git_message_validate.js"
import type {LlmChatGenerateTextOutputs, LlmChatGenerateTextResult} from "./lib_llm_chat.js"
import {llm_chat_generate_object, llm_chat_generate_text} from "./lib_llm_chat.js"
import type {LlmConfig} from "./lib_llm_config.js"
import {
  llm_tokens_debug_usage,
  llm_tokens_estimate_characters_from_tokens,
  llm_tokens_estimate_tokens_from_characters,
} from "./lib_llm_tokens.js"

async function git_message_generate_unstructured({
  llm_config,
  system_prompt,
  user_prompt,
  max_output_tokens,
}: {
  llm_config: LlmConfig
  system_prompt: string
  user_prompt: string
  max_output_tokens: number
}): Promise<LlmChatGenerateTextOutputs> {
  const outputs = await llm_chat_generate_text({llm_config, system_prompt, user_prompt, max_output_tokens})

  return outputs
}

async function git_message_generate_structured({
  llm_config,
  system_prompt,
  user_prompt,
  max_output_tokens,
}: {
  llm_config: LlmConfig
  system_prompt: string
  user_prompt: string
  max_output_tokens: number
}): Promise<LlmChatGenerateTextOutputs> {
  const schema = git_message_schema

  const {generated_object, total_usage, provider_metadata} = await llm_chat_generate_object({
    llm_config,
    system_prompt,
    user_prompt,
    max_output_tokens,
    schema,
  })

  const generated_text = git_message_schema_format(generated_object)

  return {generated_text, reasoning_text: undefined, total_usage, provider_metadata}
}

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
} {
  const {effective_context_window} = llm_config
  const {has_structured_json} = llm_config.llm_model_detail

  const system_prompt = git_message_prompt_get_system({has_structured_json, inputs})

  // Reserve room for the system prompt (over-counted) and the response, then truncate the user prompt to a
  // char budget that is under-counted, so even worst-case tokenisation stays within the context window.
  const system_tokens =
    llm_tokens_estimate_tokens_from_characters({llm_config, characters: system_prompt.length}) * PROMPT_TRUNCATION_FUDGE

  const available_tokens = effective_context_window - system_tokens - 1000

  const user_length = Math.floor(
    llm_tokens_estimate_characters_from_tokens({llm_config, tokens: available_tokens}) / PROMPT_TRUNCATION_FUDGE,
  )

  const user_prompt = git_message_prompt_get_user({
    has_structured_json,
    inputs,
    max_length: user_length,
  })

  return {system_prompt, user_prompt}
}

// Generated messages are bounded by the prompt rules (one summary plus a few short bullets), so output
// size is roughly constant per commit regardless of diff size. This is the typical body length (excluding
// the footer) seen on real runs; it is converted to tokens using the model ratio for display.
export const GIT_MESSAGE_ESTIMATED_OUTPUT_CHARACTERS = 446

// Messages are generated one at a time. Short runs took approx 2 to 3 seconds each, but a full run of 429 messages
// with DeepSeek V4.1 Flash averaged approx 3.5 including its retries, so 4 is used to estimate how long a run takes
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

async function git_message_generate_outputs({
  llm_config,
  system_prompt,
  user_prompt,
}: {
  llm_config: LlmConfig
  system_prompt: string
  user_prompt: string
}): Promise<GitMessageGenerateOutputs> {
  const {has_structured_json} = llm_config.llm_model_detail

  const max_output_tokens = 8192 // This is the maximum for some models

  llm_tokens_debug_usage({name: "Inputs", llm_config, text: system_prompt + user_prompt})

  const outputs = has_structured_json
    ? await git_message_generate_structured({llm_config, system_prompt, user_prompt, max_output_tokens})
    : await git_message_generate_unstructured({llm_config, system_prompt, user_prompt, max_output_tokens})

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
  rejected: GitMessageGenerateRejected | undefined
}

// Generate once more when the first message fails validation, since a model that breaks the format usually keeps
// to it on a second attempt. API errors are not retried here, as the AI SDK already retries the transient ones.
// The rejected attempt is returned so a caller can announce the retry and count the usage it spent.
export async function git_message_generate_retried({
  llm_config,
  system_prompt,
  user_prompt,
}: {
  llm_config: LlmConfig
  system_prompt: string
  user_prompt: string
}): Promise<GitMessageGenerateRetried> {
  const first_result = await git_message_generate_result({llm_config, system_prompt, user_prompt})

  if (first_result.error_text !== null) {
    return {result: first_result, rejected: undefined}
  }

  const {outputs} = first_result

  const validation_result = git_message_validate_get_result(outputs.generated_text)

  if (validation_result.valid) {
    return {result: first_result, rejected: undefined}
  }

  const result = await git_message_generate_result({llm_config, system_prompt, user_prompt})

  return {result, rejected: {outputs, reason: validation_result.reason}}
}
