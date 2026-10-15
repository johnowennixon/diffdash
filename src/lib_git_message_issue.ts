import {tui_quote_bracket_square} from "./lib_tui_quote.js"

// An issue key is a prefix of two to four capital letters, a hyphen or hash and a number (JN-70, AB#123)
export const GIT_MESSAGE_ISSUE_PREFIX = "[A-Z]{2,4}"
export const GIT_MESSAGE_ISSUE_KEY = String.raw`${GIT_MESSAGE_ISSUE_PREFIX}[-#]\d+`

const GIT_MESSAGE_ISSUE_KEY_PATTERN = new RegExp(`^${GIT_MESSAGE_ISSUE_KEY}$`)

export function git_message_issue_is_key(text: string): boolean {
  return GIT_MESSAGE_ISSUE_KEY_PATTERN.test(text)
}

// DiffDash and Revisionist both write an issue key on a summary line in square brackets, so the two agree
export function git_message_issue_bracket(issue_key: string): string {
  return tui_quote_bracket_square(issue_key)
}
