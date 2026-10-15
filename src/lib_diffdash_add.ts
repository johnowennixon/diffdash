import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {DIFFDASH_CONFIG_PROGRAM_NAME} from "./lib_diffdash_config.js"
import {git_message_footer_create} from "./lib_git_message_footer.js"
import {git_message_issue_bracket} from "./lib_git_message_issue.js"
import type {LlmConfig} from "./lib_llm_config.js"
import {PACKAGE_VERSION} from "./lib_package.js"

export function diffdash_add_prefix_or_suffix({
  git_message,
  add_prefix,
  add_suffix,
}: {
  git_message: string
  add_prefix: string | undefined
  add_suffix: string | undefined
}): string {
  if (!add_prefix && !add_suffix) {
    return git_message
  }

  const lines = git_message.split(LF)
  if (lines.length === 0) {
    return git_message
  }

  const formatted_prefix = add_prefix ? `${add_prefix} ` : EMPTY
  const formatted_suffix = add_suffix ? ` ${add_suffix}` : EMPTY

  lines[0] = `${formatted_prefix}${lines[0]}${formatted_suffix}`

  return lines.join(LF)
}

// The key goes in square brackets at the very start of the summary line, ahead of any prefix, as Revisionist writes it
export function diffdash_add_issue({
  git_message,
  add_issue,
}: {
  git_message: string
  add_issue: string | undefined
}): string {
  if (!add_issue) {
    return git_message
  }

  return `${git_message_issue_bracket(add_issue)} ${git_message}`
}

export function diffdash_add_footer({git_message, llm_config}: {git_message: string; llm_config: LlmConfig}): string {
  const {llm_model_name} = llm_config

  const footer = git_message_footer_create({
    program_name: DIFFDASH_CONFIG_PROGRAM_NAME,
    program_version: PACKAGE_VERSION,
    llm_model_name,
  })

  return git_message.trim() + LF + LF + footer
}
