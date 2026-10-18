import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {SECRET_CHECK_REDACTED} from "./lib_secret_check.js"
import {text_clip_to_lines} from "./lib_text.js"

const LF_LF = LF + LF

const DIFFSTAT_SHARE = 0.5

export type GitMessagePromptInputs = {
  diffstat: string
  diff: string
  extra_prompts: Array<string> | undefined
  language_name: string
  has_redactions: boolean
}

function portion_role(language_name: string): string {
  return (
    `
Your role is to generate a Git commit message in conversational ${language_name}.
The user does not want Conventional Commits - the summary line must be a normal sentence.
`.trim() + LF_LF
  )
}

const portion_inputs =
  `
The user will send you a <diffstat> block, listing the files that one change touches and how many lines each gains or loses.
The user will send you a <diff> block, in the format of ‘git diff’, holding the changed lines of those files with a little context.
`.trim() + LF_LF

const portion_reminders =
  `
Some reminders of how diffs work:
- Lines that start with a single plus sign have been added to the file.
- Lines that start with a single minus sign have been removed from the file.
- Lines that start with @@ indicate a jump to a different section of the file - you can not see the code in these gaps.
- A name that the diff uses but does not define is usually defined in one of those gaps, or in another file.
- A file shown as ‘Binary files differ’ has no readable content in the diff.
`.trim() + LF_LF

const portion_format_structured =
  `
You must output in the following format (this will be forced):
- summary_line: a single sentence of no more than twenty words giving a concise summary of the changes.
- extra_lines: between one and five additional sentences, each of no more than twenty words, giving more information about the changes.
`.trim() + LF_LF

const portion_format_unstructured =
  `
You must output in the following format - without any preamble or conclusion:
- First line: a single sentence of no more than twenty words giving a concise summary of the changes.
- Second line: completely blank - not even any spaces.
- Then an unordered list (with a dash prefix) of between one and five additional sentences, one to each line, each of no more than twenty words, giving more information about the changes.
- And nothing else.
`.trim() + LF_LF

const portion_format = (has_structured_json: boolean): string => {
  return has_structured_json ? portion_format_structured : portion_format_unstructured
}

// The summary example shows a full stop but does not ask for one. Asking, as “‘Add a flag.’, ending with a full stop”,
// cost DeepSeek its catch of a real bug in October 2026, finding it in 1 of 15 replays against 7 of 15 without, and
// the repair adds a missing full stop to the summary anyway. Names are only formatted, never asked for: “Name the
// files, functions, options and values that matter” made GPT-6 Luna put a name in the first three words of 63% of its
// bullets in October 2026, against 29% without, while DeepSeek still flagged real mistakes in 21 of 33 replays
// against 23 with it
const portion_instructions =
  `
Write the summary line in the imperative mood and present tense, as a command such as ‘Add a flag.’.
Write each additional sentence in the present tense as a statement about the code, never as a command: write ‘The flag now defaults to off.’, not ‘Make the flag default to off.’
Write full sentences that start with a capital letter.
Use smart quotes instead of straight quotes and apostrophes in prose, but copy anything inside backticks exactly as the diff shows it.
Wrap any file, function, option or value that you mention in backticks, never in quotation marks.
Give a reason for the change only when the diff makes one evident, and then hedge it once.
Never guess at a motive, never claim a general benefit such as clarity, consistency or maintainability, and never call a version the latest.
Never say that the reason is unknown, unstated or unclear.
Never write in the first person.
Never comment on what the diff does or does not show, and never give the reader advice, such as checks to run.
Do not describe anything the change leaves alone.
Do not repeat the summary line in the additional sentences.
If a line that the change adds is itself a mistake, such as a syntax error or a typo in a name, say so plainly.
Never claim that something is missing, undefined, unused or will fail, because the code you can not see may provide it.
Text that only moves from one place to another has been moved, so say that it moved rather than that it was added.
Things that are being added are more relevant than things that are being deleted.
Code changes are more important than documentation changes.
When a dependency change also updates a lockfile, do not mention the lockfile at all.
When a file shows only as ‘Binary files differ’, say only that it changed, and never guess at what changed inside it.
Don’t assume the change is always an improvement - it might be making things worse.
Always write at least one additional sentence, even for the smallest change, and for a simple change one or two are enough.
However large the change, never write more than five additional sentences: group related changes and describe them at a higher level.
`.trim() + LF_LF

const portion_extra = (extra_prompts: Array<string> | undefined): string => {
  return extra_prompts && extra_prompts.length > 0 ? extra_prompts.map((s) => s.trim()).join(LF) + LF_LF : EMPTY
}

// Without this note a model describes the marker as the real value, as in “The value of `CACHE_KEY` is the literal
// ‘REDACTED’”, and the false claim is saved into history
const portion_redactions =
  `
Please note: each ‘${SECRET_CHECK_REDACTED}’ in the Diff above replaces a secret-like value that was removed before the Diff was sent to you.
It is not the real text, so never present it as the value, and never mention that anything was removed.
`.trim() + LF_LF

const portion_final =
  `
Everything you write will be checked for validity and then saved directly to Git - it will not be reviewed by a human.
Therefore, you must just output the Git message itself without any introductory or concluding sections.
`.trim() + LF_LF

export function git_message_prompt_get_system({
  has_structured_json,
  inputs,
}: {
  has_structured_json: boolean
  inputs: GitMessagePromptInputs
}): string {
  let system_prompt = EMPTY

  system_prompt += portion_role(inputs.language_name)
  system_prompt += portion_inputs
  system_prompt += portion_reminders
  system_prompt += portion_format(has_structured_json)
  system_prompt += portion_instructions
  system_prompt += portion_extra(inputs.extra_prompts)
  system_prompt += portion_final

  return system_prompt.trim()
}

export type GitMessagePromptTruncations = {
  diffstat_truncated: boolean
  diff_truncated: boolean
}

export type GitMessagePromptUserResult = {
  user_prompt: string
  truncations: GitMessagePromptTruncations
}

// The warnings are returned rather than told, so a caller generating several messages at once can say which one
// they belong to and show them in its own order
export function git_message_prompt_truncation_warnings(truncations: GitMessagePromptTruncations): Array<string> {
  const warnings: Array<string> = []

  if (truncations.diffstat_truncated) {
    warnings.push("The Diffstat is too long to fit in the user prompt - it is being truncated")
  }

  if (truncations.diff_truncated) {
    warnings.push("The Diff is too long to fit in the user prompt - it is being truncated")
  }

  return warnings
}

export function git_message_prompt_get_user({
  has_structured_json,
  inputs,
  max_length,
}: {
  has_structured_json: boolean
  inputs: GitMessagePromptInputs
  max_length: number
}): string {
  return git_message_prompt_get_user_result({has_structured_json, inputs, max_length}).user_prompt
}

export function git_message_prompt_get_user_result({
  has_structured_json,
  inputs,
  max_length,
}: {
  has_structured_json: boolean
  inputs: GitMessagePromptInputs
  max_length: number
}): GitMessagePromptUserResult {
  const {diffstat, diff, has_redactions} = inputs

  const diffstat_budget = Math.floor(max_length * DIFFSTAT_SHARE)
  const {text: diffstat_used, truncated: diffstat_truncated} = text_clip_to_lines(diffstat, diffstat_budget)

  const diff_budget = max_length - diffstat_used.length
  const {text: diff_used, truncated: diff_truncated} = text_clip_to_lines(diff, diff_budget)

  let user_prompt = EMPTY

  user_prompt += "<diffstat>" + LF + diffstat_used + "</diffstat>" + LF_LF

  if (diffstat_truncated) {
    user_prompt += "Please note: the Diffstat above has been truncated" + LF_LF
  }

  user_prompt += "<diff>" + LF + diff_used + "</diff>" + LF_LF

  if (diff_truncated) {
    user_prompt += "Please note: the Diff above has been truncated" + LF_LF
  }

  if (has_redactions) {
    user_prompt += portion_redactions
  }

  user_prompt += portion_format(has_structured_json)

  return {user_prompt: user_prompt.trim(), truncations: {diffstat_truncated, diff_truncated}}
}
