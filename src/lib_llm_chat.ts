import type {LanguageModelUsage, ProviderMetadata, ToolSet} from "ai"
import {generateText, Output, stepCountIs} from "ai"
import type {ZodType} from "zod"

import {debug_channels, debug_inspect_when} from "./lib_debug.js"
import {Duration} from "./lib_duration.js"
import {env_get_empty, env_get_substitute} from "./lib_env.js"
import {error_get_text} from "./lib_error.js"
import {llm_api_get_ai_sdk_language_model} from "./lib_llm_api.js"
import type {LlmConfig} from "./lib_llm_config.js"
import {parse_int, parse_int_or_undefined} from "./lib_parse_number.js"
import {tell_debug} from "./lib_tell.js"
import {tui_block_string} from "./lib_tui_block.js"

type LlmChatParameters = {
  max_output_tokens: number | undefined
  timeout: number
}

function llm_chat_get_parameters(): LlmChatParameters {
  return {
    max_output_tokens: parse_int_or_undefined(env_get_empty("lib_llm_chat_max_output_tokens")),
    timeout: parse_int(env_get_substitute("lib_llm_chat_timeout", "90")),
  }
}

function llm_chat_debug_prompts({
  llm_model_name,
  system_prompt,
  user_prompt,
}: {
  llm_model_name: string
  system_prompt: string | undefined
  user_prompt: string
}): void {
  if (!debug_channels.llm_prompts) {
    return
  }

  const teller = tell_debug

  if (system_prompt) {
    tui_block_string({teller, title: `LLM system prompt (for ${llm_model_name}):`, content: system_prompt})
  }
  tui_block_string({teller, title: `LLM user prompt (for ${llm_model_name}):`, content: user_prompt})
}

export type LlmChatGenerateTextOutputs = {
  generated_text: string
  reasoning_text: string | undefined
  total_usage: LanguageModelUsage
  provider_metadata: ProviderMetadata | undefined
}

export async function llm_chat_generate_text({
  llm_config,
  system_prompt,
  user_prompt,
  max_output_tokens,
  tools,
  max_steps,
  min_steps,
}: {
  llm_config: LlmConfig
  system_prompt?: string | undefined
  user_prompt: string
  max_output_tokens: number | undefined
  tools?: ToolSet
  max_steps?: number
  min_steps?: number
}): Promise<LlmChatGenerateTextOutputs> {
  const {llm_model_name, llm_model_detail, llm_model_code, llm_api_code, llm_api_key, provider_options} = llm_config

  llm_chat_debug_prompts({system_prompt, user_prompt, llm_model_name})

  const ai_sdk_language_model = llm_api_get_ai_sdk_language_model({
    llm_model_code,
    llm_api_code,
    llm_api_key,
  })

  const {recommended_temperature, max_output_tokens: max_output_tokens_model} = llm_model_detail

  const temperature = recommended_temperature

  const {timeout, max_output_tokens: max_output_tokens_env} = llm_chat_get_parameters()

  if (max_output_tokens_env !== undefined) {
    max_output_tokens = max_output_tokens_env
  }

  max_output_tokens =
    max_output_tokens === undefined ? max_output_tokens_model : Math.min(max_output_tokens, max_output_tokens_model)

  const llm_inputs = {
    model: ai_sdk_language_model,
    system: system_prompt,
    prompt: user_prompt,
    tools,
    stopWhen: max_steps === undefined ? undefined : stepCountIs(max_steps),
    maxOutputTokens: max_output_tokens,
    temperature,
    providerOptions: provider_options,
    abortSignal: AbortSignal.timeout(timeout * 1000),
  }

  debug_inspect_when(debug_channels.llm_inputs, llm_inputs, `LLM inputs object (for ${llm_model_name})`)

  // This is liable to throw an error
  const llm_outputs = await generateText(llm_inputs)

  debug_inspect_when(debug_channels.llm_outputs, llm_outputs, `LLM outputs object (for ${llm_model_name})`)

  if (min_steps !== undefined && llm_outputs.steps.length < min_steps) {
    throw new Error("Too few steps taken")
  }

  if (max_steps !== undefined && llm_outputs.steps.length === max_steps) {
    throw new Error("Too many steps taken")
  }

  const {text: generated_text, usage: total_usage, finalStep: final_step} = llm_outputs

  return {
    generated_text,
    reasoning_text: final_step.reasoningText,
    total_usage,
    provider_metadata: final_step.providerMetadata,
  }
}

type LlmChatGenerateTextSucceeded = {
  llm_config: LlmConfig
  seconds: number
  error_text: null
  outputs: LlmChatGenerateTextOutputs
}

type LlmChatGenerateTextFailed = {
  llm_config: LlmConfig
  seconds: number
  error_text: string
  outputs: null
}

export type LlmChatGenerateTextResult = LlmChatGenerateTextSucceeded | LlmChatGenerateTextFailed

export async function llm_chat_generate_text_result({
  llm_config,
  system_prompt,
  user_prompt,
  max_output_tokens,
}: {
  llm_config: LlmConfig
  system_prompt?: string | undefined
  user_prompt: string
  max_output_tokens: number | undefined
}): Promise<LlmChatGenerateTextResult> {
  const duration = new Duration()
  duration.start()

  try {
    const outputs = await llm_chat_generate_text({llm_config, system_prompt, user_prompt, max_output_tokens})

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

type LlmChatGenerateObjectOutputs<T> = {
  generated_object: T
  total_usage: LanguageModelUsage
  provider_metadata: ProviderMetadata | undefined
}

export async function llm_chat_generate_object<T>({
  llm_config,
  user_prompt,
  system_prompt,
  max_output_tokens,
  schema,
}: {
  llm_config: LlmConfig
  user_prompt: string
  system_prompt: string | undefined
  max_output_tokens: number | undefined
  schema: ZodType<T>
}): Promise<LlmChatGenerateObjectOutputs<T>> {
  const {llm_model_name, llm_model_detail, llm_model_code, llm_api_code, llm_api_key, provider_options} = llm_config

  llm_chat_debug_prompts({system_prompt, user_prompt, llm_model_name})

  const ai_sdk_language_model = llm_api_get_ai_sdk_language_model({
    llm_model_code,
    llm_api_code,
    llm_api_key,
  })

  const {recommended_temperature, max_output_tokens: max_output_tokens_model} = llm_model_detail

  const temperature = recommended_temperature

  const {timeout, max_output_tokens: max_output_tokens_env} = llm_chat_get_parameters()

  if (max_output_tokens_env !== undefined) {
    max_output_tokens = max_output_tokens_env
  }

  // Clamp to the model’s limit, matching llm_chat_generate_text
  max_output_tokens =
    max_output_tokens === undefined ? max_output_tokens_model : Math.min(max_output_tokens, max_output_tokens_model)

  const llm_inputs = {
    model: ai_sdk_language_model,
    system: system_prompt,
    prompt: user_prompt,
    output: Output.object<T>({schema}),
    maxOutputTokens: max_output_tokens,
    temperature,
    providerOptions: provider_options,
    abortSignal: AbortSignal.timeout(timeout * 1000),
  }

  debug_inspect_when(debug_channels.llm_inputs, llm_inputs, `LLM inputs object (for ${llm_model_name})`)

  // This is liable to throw an error
  const llm_outputs = await generateText(llm_inputs)

  debug_inspect_when(debug_channels.llm_outputs, llm_outputs, `LLM outputs object (for ${llm_model_name})`)

  const {output: generated_object, usage: total_usage, finalStep: final_step} = llm_outputs

  return {generated_object, total_usage, provider_metadata: final_step.providerMetadata}
}
