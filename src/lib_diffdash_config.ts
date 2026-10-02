import {z} from "zod"

import {ABORT_EXIT_SUCCESS, abort_exit, abort_with_error} from "./lib_abort.js"
import {debug_channels, debug_inspect_when} from "./lib_debug.js"
import {diffdash_cli_parsed_args} from "./lib_diffdash_cli.js"
import {
  DIFFDASH_LLM_LOADED_HEADING,
  diffdash_llm_loaded_cents,
  diffdash_llm_model_default,
  diffdash_llm_model_details,
} from "./lib_diffdash_llm.js"
import {env_set} from "./lib_env.js"
import {file_io_read_text} from "./lib_file_io.js"
import {file_is_file} from "./lib_file_is.js"
import {file_path_absolute, file_path_home, file_path_join} from "./lib_file_path.js"
import {json5_parse} from "./lib_json5.js"
import {language_get_name_from_code} from "./lib_language.js"
import type {LlmConfig} from "./lib_llm_config.js"
import {llm_config_get, llm_config_get_all} from "./lib_llm_config.js"
import {llm_list_models} from "./lib_llm_list.js"
import {PACKAGE_NAME, PACKAGE_VERSION} from "./lib_package.js"
import {tell_plain} from "./lib_tell.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

const diffdash_config_file_schema = z
  .object({
    env: z.record(z.string(), z.string()).optional(),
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

function diffdash_config_file_read(config_file_path: string): DiffDashConfigFile {
  if (!file_is_file(config_file_path)) {
    return {}
  }

  const config_content = file_io_read_text(config_file_path)
  const parsed_json = json5_parse(config_content)

  const validation_result = diffdash_config_file_schema.safeParse(parsed_json)
  if (!validation_result.success) {
    abort_with_error(`Unable to parse DiffDash config file: ${qss(config_file_path)}`)
  }

  return validation_result.data
}

function diffdash_config_files_read_merged(): DiffDashConfigFile {
  const user_config_path = file_path_join(file_path_home(), DIFFDASH_CONFIG_FILE_NAME)
  const project_config_path = DIFFDASH_CONFIG_FILE_NAME

  const user_config = diffdash_config_file_read(user_config_path)

  // When run from the home directory both paths are the same file - don’t merge it with itself
  if (file_path_absolute(project_config_path) === user_config_path) {
    return user_config
  }

  const project_config = diffdash_config_file_read(project_config_path)

  return {
    env: {...user_config.env, ...project_config.env},
    llm_model: project_config.llm_model ?? user_config.llm_model,
    extra_prompts: [...(user_config.extra_prompts ?? []), ...(project_config.extra_prompts ?? [])],
  }
}

export function diffdash_config_get(): DiffDashConfig {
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
  } = diffdash_cli_parsed_args

  if (version) {
    tell_plain(`${PACKAGE_NAME} v${PACKAGE_VERSION}`)
    abort_exit(ABORT_EXIT_SUCCESS)
  }

  if (llm_list) {
    llm_list_models({
      llm_model_details: diffdash_llm_model_details,
      loaded_heading: DIFFDASH_LLM_LOADED_HEADING,
      loaded_cents: diffdash_llm_loaded_cents,
    })
    abort_exit(ABORT_EXIT_SUCCESS)
  }

  const config_file = diffdash_config_files_read_merged()

  // Apply env entries before the LLM config checks key availability - the config files win
  if (config_file.env) {
    for (const [key, value] of Object.entries(config_file.env)) {
      env_set(key, value)
    }
  }

  const language_name = language_get_name_from_code(language)

  // Precedence: CLI flag, then config file, then the default (which itself honours DIFFDASH_LLM_MODEL)
  const llm_model_name = llm_model ?? config_file.llm_model ?? diffdash_llm_model_default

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
    extra_prompts: config_file.extra_prompts,
  }

  debug_inspect_when(debug_channels.config, config, "config")

  return config
}
