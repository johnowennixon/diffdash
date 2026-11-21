import {ABORT_EXIT_SUCCESS, abort_exit, abort_with_error, abort_with_warning} from "./lib_abort.js"
import {ansi_blue} from "./lib_ansi.js"
import {debug_channels, debug_inspect} from "./lib_debug.js"
import {diffdash_add_footer, diffdash_add_issue, diffdash_add_prefix_or_suffix} from "./lib_diffdash_add.js"
import type {DiffDashConfig} from "./lib_diffdash_config.js"
import {error_get_message, error_get_text} from "./lib_error.js"
import {git_message_display} from "./lib_git_message_display.js"
import type {GitMessageGenerateResult} from "./lib_git_message_generate.js"
import {
  git_message_build_prompts,
  git_message_generate_result,
  git_message_generate_retried,
} from "./lib_git_message_generate.js"
import type {GitMessagePromptInputs} from "./lib_git_message_prompt.js"
import {git_message_prompt_truncation_warnings} from "./lib_git_message_prompt.js"
import {git_message_repair_describe} from "./lib_git_message_repair.js"
import {git_message_validate_check, git_message_validate_get_result} from "./lib_git_message_validate.js"
import type {SimpleGit} from "./lib_git_simple_open.js"
import {
  git_simple_open_check_no_conflicts,
  git_simple_open_check_not_bare,
  git_simple_open_git_repo,
} from "./lib_git_simple_open.js"
import {
  git_simple_staging_create_commit,
  git_simple_staging_get_staged_diff,
  git_simple_staging_get_staged_diffstat,
  git_simple_staging_has_staged_changes,
  git_simple_staging_has_unstaged_changes,
  git_simple_staging_index_is_staged,
  git_simple_staging_push_to_remote,
  git_simple_staging_stage_all_changes,
} from "./lib_git_simple_staging.js"
import {llm_results_summary} from "./lib_llm_results.js"
import {
  secret_check_approve,
  secret_check_identify,
  secret_check_redact,
  secret_check_redaction_lines,
} from "./lib_secret_check.js"
import {stdio_write_stdout, stdio_write_stdout_linefeed} from "./lib_stdio_write.js"
import {tell_action, tell_info, tell_plain, tell_success, tell_warning} from "./lib_tell.js"
import {SPACES_2} from "./lib_tui_columns.js"
import {tui_confirm} from "./lib_tui_confirm.js"
import {tui_justify_left} from "./lib_tui_justify.js"
import {tui_list_string_array_comma_separated} from "./lib_tui_list.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

async function phase_open(): Promise<SimpleGit> {
  const git = await git_simple_open_git_repo()

  await git_simple_open_check_not_bare(git)

  // Staging every change during an unresolved merge would commit the conflict markers
  await git_simple_open_check_no_conflicts(git)

  return git
}

// A commit that will need confirming can not get it without a terminal, so the run stops before it stages anything
// or pays for a message it could never commit
function phase_check_commit_confirmable(config: DiffDashConfig): void {
  const {auto_commit, disable_commit, non_interactive} = config

  if (disable_commit || auto_commit) {
    return
  }

  if (non_interactive || !process.stdin.isTTY) {
    abort_with_warning("Cannot confirm the commit because stdin is not interactive - use --auto-commit")
  }
}

async function phase_add({config, git}: {config: DiffDashConfig; git: SimpleGit}): Promise<void> {
  const {auto_add, disable_add, expect_clean, silent, non_interactive} = config

  if (debug_channels.git) {
    const status = await git.status()

    debug_inspect(status, "status")
  }

  const has_staged_changes = await git_simple_staging_has_staged_changes(git)

  if (has_staged_changes) {
    return
  }

  const has_unstaged_changes = await git_simple_staging_has_unstaged_changes(git)

  if (!has_unstaged_changes) {
    if (expect_clean) {
      if (!silent) {
        tell_info("No changes found in the repository (as expected) - there is nothing to commit")
      }
      abort_exit(ABORT_EXIT_SUCCESS)
    }
    abort_with_warning("No changes found in the repository - there is nothing to commit")
  }

  if (disable_add) {
    abort_with_warning("No staged changes found and adding changes is disabled")
  }

  if (auto_add) {
    if (!silent) {
      tell_action("Auto-adding changes")
    }
  } else {
    if (non_interactive || !process.stdin.isTTY) {
      abort_with_warning("No staged changes found and stdin is not interactive - stage changes first or use --auto-add")
    }

    const add_confirmed = await tui_confirm({
      question: "No staged changes found - would you like to add all changes?",
      default: true,
      style_message: ansi_blue,
    })

    if (!add_confirmed) {
      abort_with_warning("Please add changes before creating a commit")
    }
  }

  await git_simple_staging_stage_all_changes(git)
  if (!silent) {
    tell_success("All changed files added successfully")
  }
}

async function phase_status({config, git}: {config: DiffDashConfig; git: SimpleGit}): Promise<void> {
  const {disable_status, silent} = config

  if (disable_status || silent) {
    return
  }

  tell_info("Files staged for commit:")

  const status = await git.status()

  const files_added = status.files.filter((file) => file.index === "A")
  const files_deleted = status.files.filter((file) => file.index === "D")
  const files_renamed = status.files.filter((file) => file.index === "R")
  const files_copied = status.files.filter((file) => file.index === "C")
  const files_modified = status.files.filter((file) => file.index === "M")
  const files_type_changed = status.files.filter((file) => file.index === "T")

  const files_staged = status.files.filter((file) => git_simple_staging_index_is_staged(file.index))

  const max_length = Math.max(...files_staged.map((file) => file.path.length), 10)

  for (const file of files_added) {
    stdio_write_stdout_linefeed(
      `${SPACES_2}${tui_justify_left({width: max_length, text: file.path})}${SPACES_2}(added)`,
    )
  }

  for (const file of files_modified) {
    stdio_write_stdout_linefeed(
      `${SPACES_2}${tui_justify_left({width: max_length, text: file.path})}${SPACES_2}(modified)`,
    )
  }

  for (const file of files_type_changed) {
    stdio_write_stdout_linefeed(
      `${SPACES_2}${tui_justify_left({width: max_length, text: file.path})}${SPACES_2}(type changed)`,
    )
  }

  for (const file of files_renamed) {
    stdio_write_stdout_linefeed(
      `${SPACES_2}${tui_justify_left({width: max_length, text: file.path})}${SPACES_2}(renamed from ${file.from})`,
    )
  }

  for (const file of files_copied) {
    stdio_write_stdout_linefeed(
      `${SPACES_2}${tui_justify_left({width: max_length, text: file.path})}${SPACES_2}(copied from ${file.from})`,
    )
  }

  for (const file of files_deleted) {
    stdio_write_stdout_linefeed(
      `${SPACES_2}${tui_justify_left({width: max_length, text: file.path})}${SPACES_2}(deleted)`,
    )
  }

  if (files_staged.length === 0) {
    abort_with_warning("No files staged for commit")
  }
}

async function phase_secrets({
  config,
  diff,
}: {
  config: DiffDashConfig
  diff: string
}): Promise<{diff: string; has_redactions: boolean}> {
  const {approve_secrets, no_redact_secrets, show_redacted, just_output, silent, non_interactive} = config

  const identified = secret_check_identify(diff)

  if (approve_secrets) {
    try {
      await secret_check_approve({identified, interactive: !non_interactive})
    } catch (error) {
      abort_with_error(`Aborting: ${error_get_message(error)}`)
    }
  }

  if (no_redact_secrets) {
    return {diff, has_redactions: false}
  }

  const {text: redacted_diff, redactions} = secret_check_redact({identified})

  if (redactions.length > 0 && !silent && !just_output) {
    const redaction_lines = secret_check_redaction_lines({redactions, list_redactions: show_redacted})

    for (const line of redaction_lines) {
      tell_warning(line)
    }

    tell_info(`Redacted ${redactions.length} secret-like substring(s) from the diff before sending it to the LLM`)
  }

  return {diff: redacted_diff, has_redactions: redactions.length > 0}
}

async function phase_compare({config, git}: {config: DiffDashConfig; git: SimpleGit}): Promise<void> {
  const {silent} = config

  const {all_llm_configs, add_issue, add_prefix, add_suffix, extra_prompts, language_name} = config

  const diffstat = await git_simple_staging_get_staged_diffstat(git)
  const staged_diff = await git_simple_staging_get_staged_diff(git)

  const {diff, has_redactions} = await phase_secrets({config, diff: staged_diff})

  const inputs: GitMessagePromptInputs = {diffstat, diff, extra_prompts, language_name, has_redactions}

  if (!silent) {
    tell_action("Generating Git commit messages using all models in parallel")
  }

  // Each model has its own context window and token ratio, so whether the prompt was truncated is kept with each
  // model’s result
  const comparison_promises = all_llm_configs.map(async (llm_config) => {
    const {system_prompt, user_prompt, truncations} = git_message_build_prompts({llm_config, inputs})

    const result = await git_message_generate_result({llm_config, system_prompt, user_prompt})

    return {result, truncation_warnings: git_message_prompt_truncation_warnings(truncations)}
  })

  const all_comparisons = await Promise.all(comparison_promises)

  for (const {result, truncation_warnings} of all_comparisons) {
    const {llm_config, seconds, error_text} = result

    const {llm_model_name} = llm_config

    if (error_text !== null) {
      tell_warning(
        `Failed to generate a commit message in ${seconds} seconds using ${qss(llm_model_name)}: ${error_text}`,
      )
      continue
    }

    tell_info(`Git commit message in ${seconds} seconds using ${qss(llm_model_name)}:`)

    // Shown only beneath a model’s heading, where it qualifies the message that follows. After a failure line it
    // would read as the start of the next model’s entry, and there is no message for it to qualify
    for (const warning of truncation_warnings) {
      tell_warning(warning)
    }

    const {outputs} = result

    let {generated_text: git_message} = outputs

    const validation_result = git_message_validate_get_result(git_message)

    const teller = validation_result.valid ? tell_plain : tell_warning

    git_message = diffdash_add_prefix_or_suffix({git_message, add_prefix, add_suffix})
    git_message = diffdash_add_issue({git_message, add_issue})
    git_message = diffdash_add_footer({git_message, llm_config})

    git_message_display({git_message, teller})

    // The message shown is the repaired one, so say what was repaired to keep each model’s raw habits visible
    const repair_phrases = git_message_repair_describe(outputs.repairs)

    if (repair_phrases.length > 0) {
      tell_info(`Repaired: ${tui_list_string_array_comma_separated(repair_phrases)}`)
    }
  }

  const all_results: Array<GitMessageGenerateResult> = all_comparisons.map(({result}) => result)

  llm_results_summary(all_results)
}

async function phase_generate({config, git}: {config: DiffDashConfig; git: SimpleGit}): Promise<string> {
  const {
    disable_preview,
    add_issue,
    add_prefix,
    add_suffix,
    fallback,
    llm_config,
    just_output,
    silent,
    extra_prompts,
    language_name,
  } = config

  const {llm_model_name} = llm_config

  const diffstat = await git_simple_staging_get_staged_diffstat(git)
  const staged_diff = await git_simple_staging_get_staged_diff(git)

  const {diff, has_redactions} = await phase_secrets({config, diff: staged_diff})

  const inputs: GitMessagePromptInputs = {diffstat, diff, extra_prompts, language_name, has_redactions}

  if (!silent && !just_output) {
    tell_action(`Generating the Git commit message using ${qss(llm_model_name)}`)
  }

  const {system_prompt, user_prompt, truncations} = git_message_build_prompts({llm_config, inputs})

  for (const warning of git_message_prompt_truncation_warnings(truncations)) {
    tell_warning(warning)
  }

  const {result, rejections} = await git_message_generate_retried({llm_config, system_prompt, user_prompt})

  // Always announce a retry, even when silent, as it explains a slower run
  for (const rejected of rejections) {
    tell_warning(`Generated commit message failed validation: ${rejected.reason}`)
    tell_warning("Generating the commit message again")
  }

  const {error_text} = result

  let git_message: string
  let used_fallback = false

  if (error_text === null) {
    git_message = result.outputs.generated_text
  } else if (fallback === undefined) {
    abort_with_error(`Failed to generate a commit message using ${qss(llm_model_name)}: ${error_text}`)
  } else {
    // Always announce a fallback, even when silent, so the reason is not lost (e.g. logged by callers)
    tell_warning(`Failed to generate a commit message using ${qss(llm_model_name)}: ${error_text}`)
    tell_warning("Using the fallback commit message instead")

    git_message = fallback
    used_fallback = true
  }

  // The fallback message is supplied by the user, so it is exempt from validation
  if (!used_fallback) {
    if (fallback === undefined) {
      git_message_validate_check(git_message)
    } else {
      const validation_result = git_message_validate_get_result(git_message)

      if (!validation_result.valid) {
        tell_warning(`Generated commit message failed validation: ${validation_result.reason}`)
        tell_warning("Using the fallback commit message instead")

        git_message = fallback
        used_fallback = true
      }
    }
  }

  git_message = diffdash_add_prefix_or_suffix({git_message, add_prefix, add_suffix})
  git_message = diffdash_add_issue({git_message, add_issue})

  // The footer credits the LLM, so a fallback message does not get one
  if (!used_fallback) {
    git_message = diffdash_add_footer({git_message, llm_config})
  }

  if (just_output) {
    stdio_write_stdout(git_message)
  } else if (!disable_preview && !silent) {
    git_message_display({git_message, teller: tell_plain})
  }

  return git_message
}

async function phase_commit({
  config,
  git,
  git_message,
}: {
  config: DiffDashConfig
  git: SimpleGit
  git_message: string
}): Promise<void> {
  const {auto_commit, disable_commit, user_name, user_email, no_verify, silent} = config

  if (disable_commit) {
    return
  }

  if (auto_commit) {
    if (!silent) {
      tell_action("Auto-committing changes")
    }
  } else {
    phase_check_commit_confirmable(config)

    const commit_confirmed = await tui_confirm({
      question: "Do you want to commit these changes?",
      default: true,
      style_message: ansi_blue,
    })

    if (!commit_confirmed) {
      abort_with_warning("Commit cancelled by user")
    }
  }

  await git_simple_staging_create_commit({git, git_message, user_name, user_email, no_verify})

  if (!silent) {
    tell_success("Changes committed successfully")
  }
}

async function phase_push({config, git}: {config: DiffDashConfig; git: SimpleGit}): Promise<void> {
  const {auto_push, disable_commit, disable_push, no_verify, force, silent, non_interactive} = config

  if (disable_push || disable_commit) {
    return
  }

  if (auto_push) {
    if (!silent) {
      tell_action("Auto-pushing changes")
    }
  } else {
    if (non_interactive || !process.stdin.isTTY) {
      abort_with_warning("Changes were committed but not pushed because stdin is not interactive - use --auto-push")
    }

    const push_confirmed = await tui_confirm({
      question: "Do you want to push these changes?",
      default: true,
      style_message: ansi_blue,
    })

    if (!push_confirmed) {
      return
    }
  }

  try {
    await git_simple_staging_push_to_remote({git, no_verify, force})
  } catch (error) {
    abort_with_error(`Failed to push to remote: ${error_get_text(error)}`)
  }

  if (!silent) {
    tell_success("Changes pushed successfully")
  }
}

export async function diffdash_sequence_normal(config: DiffDashConfig): Promise<void> {
  const git = await phase_open()

  phase_check_commit_confirmable(config)

  await phase_add({config, git})
  await phase_status({config, git})
  const git_message = await phase_generate({config, git})
  await phase_commit({config, git, git_message})
  await phase_push({config, git})
}

export async function diffdash_sequence_output(config: DiffDashConfig): Promise<void> {
  const git = await phase_open()

  // This sequence never stages anything itself, so an empty index would send the LLM an empty diff to describe
  if (!(await git_simple_staging_has_staged_changes(git))) {
    abort_with_warning("No staged changes found - stage changes before asking for a message")
  }

  await phase_generate({config, git})
}

export async function diffdash_sequence_compare(config: DiffDashConfig): Promise<void> {
  const git = await phase_open()

  await phase_add({config, git})
  await phase_status({config, git})
  await phase_compare({config, git})
}
