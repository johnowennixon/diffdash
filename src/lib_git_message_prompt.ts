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
The user will send you a <diffstat> block, the output of a ‘git diff --staged --stat’ command.
The user will send you a <diff> block, the output of a ‘git diff --staged’ command.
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
- summary_line: a single sentence giving a concise summary of the changes.
- extra_lines: additional sentences giving more information about the changes.
`.trim() + LF_LF

const portion_format_unstructured =
  `
You must output in the following format - without any preamble or conclusion:
- First line: a single sentence giving a concise summary of the changes.
- Second line: completely blank - not even any spaces.
- Then an unordered list (with a dash prefix) of additional sentences giving more information about the changes.
- And nothing else.
`.trim() + LF_LF

const portion_format = (has_structured_json: boolean): string => {
  return has_structured_json ? portion_format_structured : portion_format_unstructured
}

// Only the summary line is a command. Asking for the imperative throughout, alongside “Be humble”, gave bullets that
// order the reader to doubt, such as “Suspect that…” and “Hope that…”: DeepSeek wrote 15 across 432 commits in October
// 2026, and none once the bullets became statements. The line “Write prose rather than making lists” stays, although
// the output is a list, because GPT-4.1 mini behaves badly without it: in October 2026 it wrote 57 of 164 bullets as
// commands without the line, against 30 of 173 with it. The line “Focus on why things were changed” is gone because it
// asked for reasons the diff can not show: without it, hedged bullets roughly halved and claims of general benefit fell
// for every model. The line “Be humble” stays because dropping it turned the same guesses into statements of fact. The
// line asking for mistakes in the added lines to be named lifted DeepSeek from 4 to 32 of 33 replays flagging a known
// mistake, with no false alarm. It asks for a plain statement, and the bullets ask for the third person, because “say
// so plainly” drew Haiku into writing about itself: it used “I” in 19 of 40 messages, against 3 with both changes. The
// cost is DeepSeek flagging 49 of 66 known mistakes rather than 63. Asking for the additional sentences to begin in
// varied ways cut the bullets opening with “The” from 72% to 59% for GPT-6 Luna and from 63% to 50% for DeepSeek, and
// DeepSeek flagged 59 of 66 known mistakes against 49 without it
const portion_instructions =
  `
Write the summary line in the imperative mood and present tense, and the additional sentences in the present tense as plain statements in the third person.
Please write in full sentences that start with a capital letter.
Vary how the additional sentences begin.
Write prose rather than making lists.
Keep each sentence no longer than about twenty words.
Use smart quotes instead of straight quotes and apostrophes.
Things that are being added are more relevant than things that are being deleted.
Code changes are more important than documentation changes.
Be humble - you don’t really know why the change was made.
Don’t assume the change is always an improvement - it might be making things worse.
If a line that the change adds is itself a mistake, such as a syntax error or a typo in a name, describe the mistake in a plain statement.
The number of additional sentences should depend upon the complexity of the change.
A simple change needs only two additional sentences scaling up to a complex change with five additional sentences.
If there are a lot of changes, you will need to summarize even more.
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
