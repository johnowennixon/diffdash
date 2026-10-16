import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {ASTERISK, DASH, DOT, SPACE} from "./lib_char_punctuation.js"
import {english_count} from "./lib_english.js"
import {git_message_sentence_is_ended, git_message_sentence_split} from "./lib_git_message_sentence.js"

const BULLET_PREFIX = DASH + SPACE

// Counts of each repair made to a generated message, so a caller can report how much fixing a model needed
export type GitMessageRepairs = {
  trailing_whitespace: number
  blank_lines: number
  empty_bullets: number
  asterisk_bullets: number
  split_bullets: number
  summary_full_stops: number
  summary_blank_lines: number
}

export type GitMessageRepairResult = {
  git_message: string
  repairs: GitMessageRepairs
}

export function git_message_repair_none(): GitMessageRepairs {
  return {
    trailing_whitespace: 0,
    blank_lines: 0,
    empty_bullets: 0,
    asterisk_bullets: 0,
    split_bullets: 0,
    summary_full_stops: 0,
    summary_blank_lines: 0,
  }
}

// One phrase per kind of repair made, such as ‘split 2 bullets’, so a caller can show how much fixing a model needed
export function git_message_repair_describe(repairs: GitMessageRepairs): Array<string> {
  const {
    trailing_whitespace,
    blank_lines,
    empty_bullets,
    asterisk_bullets,
    split_bullets,
    summary_full_stops,
    summary_blank_lines,
  } = repairs

  const phrases: Array<string> = []

  if (summary_full_stops > 0) {
    phrases.push("added a full stop to the summary line")
  }

  if (summary_blank_lines > 0) {
    phrases.push("added the blank line after the summary line")
  }

  if (split_bullets > 0) {
    phrases.push(`split ${english_count("bullet", split_bullets)}`)
  }

  if (empty_bullets > 0) {
    phrases.push(`dropped ${english_count("empty bullet", empty_bullets)}`)
  }

  if (blank_lines > 0) {
    phrases.push(`dropped ${english_count("blank line", blank_lines)}`)
  }

  if (asterisk_bullets > 0) {
    phrases.push(`changed ${english_count("asterisk bullet", asterisk_bullets)} to dashes`)
  }

  if (trailing_whitespace > 0) {
    phrases.push(`trimmed trailing whitespace from ${english_count("line", trailing_whitespace)}`)
  }

  return phrases
}

// Only repairs that lose nothing the model wrote are made here; anything else is left for the validator to reject
export function git_message_repair(git_message: string): GitMessageRepairResult {
  const repairs = git_message_repair_none()

  // Surrounding whitespace is not counted, as plain-text models routinely end with a newline
  const lines = git_message.trim().split(LF)

  // A first bullet placed straight under the summary is missing only the blank line between them, which loses
  // nothing to add. A second line that is not a bullet is left for the validator, as it may be meant as prose.
  const second_line = lines[1]?.trimEnd()
  if (second_line?.startsWith(BULLET_PREFIX) || second_line?.startsWith(ASTERISK + SPACE)) {
    lines.splice(1, 0, EMPTY)
    repairs.summary_blank_lines++
  }

  const repaired_lines: Array<string> = []

  for (const [index, line] of lines.entries()) {
    let repaired_line = line.trimEnd()

    // The summary and the line after it are otherwise left to the validator
    if (index >= 2) {
      if (repaired_line === EMPTY) {
        repairs.blank_lines++
        continue
      }

      if (repaired_line === DASH || repaired_line === ASTERISK) {
        repairs.empty_bullets++
        continue
      }

      if (repaired_line.startsWith(ASTERISK + SPACE)) {
        repaired_line = DASH + repaired_line.slice(ASTERISK.length)
        repairs.asterisk_bullets++
      }
    }

    if (repaired_line.length !== line.length && line.trim() !== EMPTY) {
      repairs.trailing_whitespace++
    }

    // A summary that is otherwise a sentence but lacks its final mark gains a full stop, which loses nothing
    if (index === 0 && repaired_line !== EMPTY && !git_message_sentence_is_ended(repaired_line)) {
      repaired_line += DOT
      repairs.summary_full_stops++
    }

    if (index >= 2 && repaired_line.startsWith(BULLET_PREFIX)) {
      const sentences = git_message_sentence_split(repaired_line.slice(BULLET_PREFIX.length))

      if (sentences.length > 1) {
        repairs.split_bullets++
      }

      for (const sentence of sentences) {
        repaired_lines.push(BULLET_PREFIX + sentence)
      }

      continue
    }

    repaired_lines.push(repaired_line)
  }

  return {git_message: repaired_lines.join(LF), repairs}
}
