import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {tell_warning} from "./lib_tell.js"
import {text_clip_to_lines} from "./lib_text.js"

const LF_LF = LF + LF

const DIFFSTAT_SHARE = 0.5

export type GitMessagePromptInputs = {
  diffstat: string
  diff: string
  extra_prompts: Array<string> | undefined
  language_name: string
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

const portion_instructions =
  `
Write the summary line in the imperative mood and present tense.
Write the additional sentences in the present tense, describing what the change does and what effect it has.
Write full sentences that start with a capital letter, of no more than twenty words each.
Use smart quotes instead of straight quotes and apostrophes.
Name the files, functions, options and values that matter, wrapped in backticks.
Give a reason for the change only when the diff makes one evident, and then hedge it once with a word such as “probably”.
Never say that the reason is unknown, unstated or unclear.
Never write in the first person.
Do not describe anything the change leaves alone.
Do not repeat the summary line in the additional sentences.
If the diff seems to introduce a mistake, such as a syntax error or a typo in a name, say so plainly.
Things that are being added are more relevant than things that are being deleted.
Code changes are more important than documentation changes.
A lockfile update that follows a dependency change needs no sentence of its own.
Don’t assume the change is always an improvement - it might be making things worse.
Write at least two additional sentences for a simple change, and up to five for a complex one.
If there are a lot of changes, describe them at a higher level.
`.trim() + LF_LF

const portion_extra = (extra_prompts: Array<string> | undefined): string => {
  return extra_prompts && extra_prompts.length > 0 ? extra_prompts.map((s) => s.trim()).join(LF) + LF_LF : EMPTY
}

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

export function git_message_prompt_get_user({
  has_structured_json,
  inputs,
  max_length,
}: {
  has_structured_json: boolean
  inputs: GitMessagePromptInputs
  max_length: number
}): string {
  const {diffstat, diff} = inputs

  const diffstat_budget = Math.floor(max_length * DIFFSTAT_SHARE)
  const {text: diffstat_used, truncated: diffstat_truncated} = text_clip_to_lines(diffstat, diffstat_budget)

  const diff_budget = max_length - diffstat_used.length
  const {text: diff_used, truncated: diff_truncated} = text_clip_to_lines(diff, diff_budget)

  if (diffstat_truncated) {
    tell_warning("The Diffstat is too long to fit in the user prompt - it is being truncated")
  }

  if (diff_truncated) {
    tell_warning("The Diff is too long to fit in the user prompt - it is being truncated")
  }

  let user_prompt = EMPTY

  user_prompt += "<diffstat>" + LF + diffstat_used + "</diffstat>" + LF_LF

  if (diffstat_truncated) {
    user_prompt += "Please note: the Diffstat above has been truncated" + LF_LF
  }

  user_prompt += "<diff>" + LF + diff_used + "</diff>" + LF_LF

  if (diff_truncated) {
    user_prompt += "Please note: the Diff above has been truncated" + LF_LF
  }

  user_prompt += portion_format(has_structured_json)

  return user_prompt.trim()
}
