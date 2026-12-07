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

// Paragraphs are wrapped by lib_cli, so the prose stays flush left. Only the example lines are indented. The examples
// name the command literally, because the usage line shows the built file’s name, which is not what users type.
const DIFFDASH_CLI_EPILOGUE = `
DiffDash commits the changes staged in the current Git repository, with a message written by an LLM from the staged diff, then pushes the commit. It asks before staging, committing and pushing, unless the matching --auto- option is given, and --disable-add, --disable-commit and --disable-push each stop the run before their step.

If nothing is staged, it offers to stage every change in the working tree, including untracked files and deletions, wherever in the repository it is run. Option --auto-add stages them without asking, and --disable-add stops instead. If anything is already staged, only that is committed, and unstaged changes are left alone.

The staged files are listed, then the diff and its summary of changed files are sent to the LLM. The diff is cut short, with a warning, when it would not fit the model’s input. A reply that breaks the layout rules is repaired where no text would be lost, and generated afresh up to two more times if it still fails. If it fails a third time, or the LLM call fails, the run stops with the changes still staged, unless --fallback gives a message to use instead. Every generated message gets a footer naming DiffDash, its version, the time and the model, but a fallback message does not. Options --add-issue, --add-prefix and --add-suffix then change the summary line.

The push is a plain git push with --follow-tags, so where it goes depends on Git’s own push settings, and a branch without an upstream fails to push unless Git is set to create one. A failed push leaves the commit in place, and the run exits with failure.

Things to know before running it:

The message is paid for before the commit is confirmed, so declining the commit throws away a message that has already been paid for. Changes that DiffDash staged itself stay staged whenever the run stops.

Without a terminal, or with --non-interactive, any question stops the run instead. If the commit would need confirming, the run stops before it stages or generates anything, so give --auto-commit or --disable-commit. A push that would need confirming stops only after the commit has been made, and the run then exits with failure, so a script should give --auto-push or --disable-push as well.

The run refuses to start in a bare repository or while a merge has unresolved conflicts.

Option --no-verify skips the Git hooks of both the commit and the push. To skip only those of the push, give --disable-push and then run git push --no-verify.

Secret-looking strings are redacted from the diff before it is sent, and the run says how many there were. Redacting changes only what the LLM sees, so the secrets are still committed and pushed. Option --show-redacted lists each one, which prints it to the terminal, and --approve-secrets stops the run when the diff holds a recognised secret.

Option --llm-compare sends the staged diff to every model DiffDash offers that some provider key reaches, prints each message, and commits nothing. When nothing is staged, it still stages changes as a normal run does, and leaves them staged. Option --llm-excludes drops a model when a value names the provider it would be sent to, such as openai, or appears anywhere in the model’s name.

Option --just-output prints only the message, for a script to capture. It needs changes to be staged already, and never stages, commits or pushes.

Each provider’s API key is read from its environment variable, such as OPENAI_API_KEY. A model that Anthropic, DeepSeek, Google or OpenAI serves directly is sent there when that provider’s key is set, and otherwise through OpenRouter when OPENROUTER_API_KEY is set. The run stops only if no key reaches the chosen model.

A .diffdash.json5 file is read from the home directory and from the top of the repository, wherever in it DiffDash is run, and the repository’s file wins. It may set llm_model, language, extra_prompts, which are added to the instructions the LLM is given, and env, whose entries override variables already set in the shell. Any other key stops the run. The model comes from --llm-model, then the DIFFDASH_LLM_MODEL variable, then a config file, then the built-in default, and the help for --llm-model names the one a run would use and where it came from.

Examples:
  diffdash
  diffdash --auto-add --auto-commit --auto-push
  diffdash --non-interactive --auto-commit --auto-push --add-issue ABC-123
  diffdash --disable-commit --llm-model claude-haiku-5.5-none
  diffdash --llm-compare --llm-excludes deepseek gpt-5.6
  git commit -m "$(diffdash --just-output)"
`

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

  const parser = cli_make_parser({
    cli_schema,
    description: "DiffDash - generate Git commit messages using AI",
    epilogue: DIFFDASH_CLI_EPILOGUE,
  })

  return parser.parsed_args
}
