import type {CliChoiceOptional, CliParsedArgs} from "./lib_cli.js"
import {
  cli_boolean_always,
  cli_choice_optional,
  cli_list_space_optional,
  cli_make_parser,
  cli_string_optional,
} from "./lib_cli.js"
import {diffdash_llm_model_choices} from "./lib_diffdash_llm.js"
import {language_get_code_choices} from "./lib_language.js"

const LANGUAGE_HELP = "choose the language for commit messages"
const LLM_MODEL_HELP = "choose the Large Language Model by name"

function diffdash_cli_language_option(help: string): CliChoiceOptional<string> {
  return cli_choice_optional<string>({help, choices: language_get_code_choices()})
}

function diffdash_cli_llm_model_option(help: string): CliChoiceOptional<string> {
  return cli_choice_optional<string>({help, choices: diffdash_llm_model_choices})
}

const diffdash_cli_schema = {
  version: cli_boolean_always({help: "show program version information and exit"}),

  auto_add: cli_boolean_always({help: "if nothing is staged, stage all changes without confirmation"}),
  auto_commit: cli_boolean_always({help: "automatically commit changes without confirmation"}),
  auto_push: cli_boolean_always({help: "automatically push changes after commit without confirmation"}),

  disable_add: cli_boolean_always({help: "disable adding unstaged changes - exit if no changes staged"}),
  disable_status: cli_boolean_always({help: "disable listing the staged files before generating a message"}),
  disable_preview: cli_boolean_always({help: "disable previewing the generated message"}),
  disable_commit: cli_boolean_always({help: "disable committing changes - exit after generating the message"}),
  disable_push: cli_boolean_always({help: "disable pushing changes - exit after making the commit"}),

  expect_clean: cli_boolean_always({
    help: "exit successfully rather than with a warning when the repository has no changes at all",
  }),

  add_issue: cli_string_optional({
    help: "add an issue key in square brackets to the start of the commit message summary line",
    metavar: "ISSUE",
  }),
  add_prefix: cli_string_optional({help: "add a prefix to the commit message summary line", metavar: "PREFIX"}),
  add_suffix: cli_string_optional({help: "add a suffix to the commit message summary line", metavar: "SUFFIX"}),

  fallback: cli_string_optional({
    help: "commit message to use if the LLM fails to generate a valid one",
    metavar: "MESSAGE",
  }),

  // No default here, so that a language named in a config file can apply when this flag is not given
  language: diffdash_cli_language_option(LANGUAGE_HELP),

  llm_list: cli_boolean_always({help: "display a list of available Large Language Models and exit"}),
  llm_compare: cli_boolean_always({help: "compare the generated messages from all models - but do not commit"}),
  // No default here, so that a model named in a config file can apply when this flag is not given
  llm_model: diffdash_cli_llm_model_option(LLM_MODEL_HELP),
  llm_excludes: cli_list_space_optional({help: "models to exclude from comparison", metavar: "MODEL"}),

  approve_secrets: cli_boolean_always({
    help: "stop if the diff holds a secret, and ask before going on if it holds a possible one",
  }),
  no_redact_secrets: cli_boolean_always({help: "bypass redacting suspected secrets in diffs sent to the LLM"}),
  show_redacted: cli_boolean_always({help: "list each redacted secret as well as reporting how many there were"}),

  user_name: cli_string_optional({help: "override the Git user name when committing", metavar: "NAME"}),
  user_email: cli_string_optional({help: "override the Git user email when committing", metavar: "EMAIL"}),

  no_verify: cli_boolean_always({help: "bypass git hooks when committing or pushing to Git"}),

  force: cli_boolean_always({help: "apply force when pushing to Git"}),

  just_output: cli_boolean_always({help: "just output the commit message for use in scripts"}),

  silent: cli_boolean_always({help: "suppress all normal output - errors and aborts still display"}),

  non_interactive: cli_boolean_always({help: "abort instead of prompting"}),

  debug_llm_prompts: cli_boolean_always({help: "debug prompts sent to the LLM"}),
  debug_llm_inputs: cli_boolean_always({help: "debug inputs object sent to the LLM"}),
  debug_llm_outputs: cli_boolean_always({help: "debug outputs object received from the LLM"}),
}

// The default language and model are known only once the config files are read, so the caller supplies their
// descriptions. Replacing an existing key keeps its place, so each option stays where the schema lists it in the help.
export function diffdash_cli_parse({
  language_default,
  llm_model_default,
}: {
  language_default: string
  llm_model_default: string
}): CliParsedArgs<typeof diffdash_cli_schema> {
  const cli_schema = {
    ...diffdash_cli_schema,
    language: diffdash_cli_language_option(`${LANGUAGE_HELP} (defaults to ${language_default})`),
    llm_model: diffdash_cli_llm_model_option(`${LLM_MODEL_HELP} (defaults to ${llm_model_default})`),
  }

  const parser = cli_make_parser({cli_schema, description: "DiffDash - generate Git commit messages using AI"})

  return parser.parsed_args
}
