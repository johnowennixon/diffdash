import {z} from "zod"

import {ABORT_EXIT_SUCCESS, abort_exit, abort_with_error} from "./lib_abort.js"
import {debug_channels, debug_inspect_when} from "./lib_debug.js"
import {diffdash_cli_parse} from "./lib_diffdash_cli.js"
import {DIFFDASH_LLM_LOADED, diffdash_llm_model_default_get, diffdash_llm_model_details} from "./lib_diffdash_llm.js"
import {dir_work_get} from "./lib_dir_work.js"
import {env_set} from "./lib_env.js"
import {file_path_home} from "./lib_file_path.js"
import {git_message_issue_is_key} from "./lib_git_message_issue.js"
import {language_default_get, language_get_name_from_code} from "./lib_language.js"
import type {LlmConfig} from "./lib_llm_config.js"
import {llm_config_get, llm_config_get_all} from "./lib_llm_config.js"
import {llm_list_models} from "./lib_llm_list.js"
import {llm_model_check_known} from "./lib_llm_model.js"
import {PACKAGE_VERSION} from "./lib_package.js"
import {tell_plain} from "./lib_tell.js"
import type {ToolConfigFiles} from "./lib_tool_config.js"
import {
  tool_config_default_describe,
  tool_config_files_list,
  tool_config_files_read,
  tool_config_files_record,
  tool_config_files_value,
  tool_config_project_dir,
} from "./lib_tool_config.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

// Hard-coded rather than read from the package name, which differs when this code runs from another package’s build
export const DIFFDASH_CONFIG_PROGRAM_NAME = "diffdash"

const diffdash_config_file_schema = z
  .object({
    env: z.record(z.string(), z.string()).optional(),
    language: z.string().optional(),
    llm_model: z.string().optional(),
    extra_prompts: z.string().array().optional(),
  })
  .strict()

type DiffDashConfigFile = z.infer<typeof diffdash_config_file_schema>

export type DiffDashConfig = {
  auto_add: boolean
  auto_commit: boolean
  auto_push: boolean
  disable_add: boolean
  disable_commit: boolean
  disable_preview: boolean
  disable_status: boolean
  disable_push: boolean
  expect_clean: boolean
  add_issue: string | undefined
  add_prefix: string | undefined
  add_suffix: string | undefined
  fallback: string | undefined
  language_name: string
  llm_compare: boolean
  llm_config: LlmConfig
  all_llm_configs: Array<LlmConfig>
  approve_secrets: boolean
  no_redact_secrets: boolean
  show_redacted: boolean
  user_name: string | undefined
  user_email: string | undefined
  no_verify: boolean
  force: boolean
  just_output: boolean
  silent: boolean
  non_interactive: boolean
  extra_prompts?: Array<string> | undefined
}

const DIFFDASH_CONFIG_FILE_NAME = ".diffdash.json5"

function diffdash_config_files_read(): ToolConfigFiles<DiffDashConfigFile> {
  return tool_config_files_read({
    file_name: DIFFDASH_CONFIG_FILE_NAME,
    schema: diffdash_config_file_schema,
    tool_title: "DiffDash",
    home_dir: file_path_home(),
    project_dir: tool_config_project_dir(dir_work_get()),
  })
}

export function diffdash_config_get(): DiffDashConfig {
  // The config files are read before the arguments are parsed, so that the help can name the model a run would use
  const config_files = diffdash_config_files_read()

  // Apply env entries before the LLM config checks key availability - the config files win
  const config_env = tool_config_files_record({files: config_files, pick: (data) => data.env})
  for (const [key, value] of Object.entries(config_env)) {
    env_set(key, value)
  }

  // Precedence: CLI flag, then DIFFDASH_LLM_MODEL, then config file, then the built-in default
  const config_llm_model = tool_config_files_value({files: config_files, pick: (data) => data.llm_model})
  const llm_model_default = diffdash_llm_model_default_get(config_llm_model)

  // Precedence: CLI flag, then config file, then English
  const config_language = tool_config_files_value({files: config_files, pick: (data) => data.language})
  const language_default = language_default_get(config_language)

  const {
    version,
    auto_add,
    auto_commit,
    auto_push,
    disable_add,
    disable_commit,
    disable_preview,
    disable_status,
    disable_push,
    expect_clean,
    add_issue,
    add_prefix,
    add_suffix,
    fallback,
    language,
    llm_list,
    llm_compare,
    llm_model,
    llm_excludes,
    approve_secrets,
    no_redact_secrets,
    show_redacted,
    user_name,
    user_email,
    no_verify,
    force,
    just_output,
    silent,
    non_interactive,
    debug_llm_prompts,
    debug_llm_inputs,
    debug_llm_outputs,
  } = diffdash_cli_parse({
    language_default: tool_config_default_describe(language_default),
    llm_model_default: tool_config_default_describe(llm_model_default),
  })

  if (version) {
    tell_plain(`${DIFFDASH_CONFIG_PROGRAM_NAME} v${PACKAGE_VERSION}`)
    abort_exit(ABORT_EXIT_SUCCESS)
  }

  if (llm_list) {
    llm_list_models({llm_model_details: diffdash_llm_model_details, loaded: DIFFDASH_LLM_LOADED})
    abort_exit(ABORT_EXIT_SUCCESS)
  }

  if (add_issue !== undefined && !git_message_issue_is_key(add_issue)) {
    abort_with_error(
      `The issue key ${qss(add_issue)} is not two to four capital letters, a hyphen or hash and a number`,
    )
  }

  const language_name = language_get_name_from_code(language ?? language_default.value)

  const llm_model_name = llm_model ?? llm_model_default.value

  // The parser checks --llm-model, so only a default from the environment or a config file can be unknown
  if (llm_model === undefined) {
    const {source} = llm_model_default
    llm_model_check_known({llm_model_details: diffdash_llm_model_details, llm_model_name, source})
  }

  const llm_config = llm_config_get({llm_model_details: diffdash_llm_model_details, llm_model_name})
  const all_llm_configs = llm_config_get_all({llm_model_details: diffdash_llm_model_details, llm_excludes})

  debug_channels.llm_prompts = debug_llm_prompts
  debug_channels.llm_inputs = debug_llm_inputs
  debug_channels.llm_outputs = debug_llm_outputs

  const config: DiffDashConfig = {
    auto_add,
    auto_commit,
    auto_push,
    disable_add,
    disable_commit,
    disable_preview,
    disable_status,
    disable_push,
    expect_clean,
    add_issue,
    add_prefix,
    add_suffix,
    fallback,
    language_name,
    approve_secrets,
    no_redact_secrets,
    show_redacted,
    user_name,
    user_email,
    no_verify,
    force,
    llm_compare,
    llm_config,
    all_llm_configs,
    just_output,
    silent,
    non_interactive,
    extra_prompts: tool_config_files_list({files: config_files, pick: (data) => data.extra_prompts}),
  }

  debug_inspect_when(debug_channels.config, config, "config")

  return config
}
