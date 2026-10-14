import {abort_with_error} from "./lib_abort.js"
import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {ASTERISK, DASH, SPACE} from "./lib_char_punctuation.js"
import {git_message_display} from "./lib_git_message_display.js"
import {git_message_sentence_is_ended} from "./lib_git_message_sentence.js"
import {tell_warning} from "./lib_tell.js"

const DEFAULT_MIN_LENGTH = 40
const DEFAULT_MAX_LENGTH = 4000

type GitMessageValidateSucceeded = {
  valid: true
  reason?: never
}

type GitMessageValidateFailed = {
  valid: false
  reason: string
}

export type GitMessageValidateResult = GitMessageValidateSucceeded | GitMessageValidateFailed

export function git_message_validate_get_result(git_message: string): GitMessageValidateResult {
  const min_length = DEFAULT_MIN_LENGTH
  const max_length = DEFAULT_MAX_LENGTH

  if (!git_message || git_message.trim() === EMPTY) {
    return {
      valid: false,
      reason: "message is empty",
    }
  }

  if (git_message.length < min_length) {
    return {
      valid: false,
      reason: `too short (minimum ${min_length} characters)`,
    }
  }

  if (git_message.length > max_length) {
    return {
      valid: false,
      reason: `too long (maximum ${max_length} characters)`,
    }
  }

  const lines = git_message.trim().split(LF)

  if (lines.length < 3) {
    return {
      valid: false,
      reason: "need at least 3 lines",
    }
  }

  if (lines[1] && lines[1].trim() !== EMPTY) {
    return {
      valid: false,
      reason: "missing blank line after summary line",
    }
  }

  // Each reason names the line, counting the summary as line 1, so a rejected message can be diagnosed by eye
  for (const [index, line] of lines.slice(2).entries()) {
    const line_number = index + 3

    const trimmed_line = line.trim()

    if (trimmed_line === DASH || trimmed_line === ASTERISK) {
      return {
        valid: false,
        reason: `line ${line_number} is an empty bullet`,
      }
    }

    if (!line.startsWith(DASH + SPACE) && !line.startsWith(ASTERISK + SPACE)) {
      return {
        valid: false,
        reason: `line ${line_number} is not a bullet`,
      }
    }

    // A bullet that stops in mid-sentence is usually one fragment of a sentence broken across several bullets
    if (!git_message_sentence_is_ended(trimmed_line)) {
      return {
        valid: false,
        reason: `line ${line_number} does not end a sentence`,
      }
    }
  }

  return {
    valid: true,
  }
}

export function git_message_validate_check(git_message: string): void {
  const validation_result = git_message_validate_get_result(git_message)

  if (!validation_result.valid) {
    git_message_display({git_message, teller: tell_warning})

    abort_with_error(`Generated commit message failed validation: ${validation_result.reason}`)
  }
}
