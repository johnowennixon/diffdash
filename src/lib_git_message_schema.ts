import {z} from "zod"

import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"

export const git_message_schema = z.object({
  summary_line: z
    .string()
    .describe("A single sentence of no more than twenty words giving a concise summary of the changes."),
  // Deliberately no minimum length. A ‘.min(2)’ was tried in September 2026 to stop GPT-6 Luna leaving the list
  // empty, but it padded the list with empty and junk lines instead, and Anthropic’s structured output does not
  // enforce the minimum, so its shorter replies failed this schema outright.
  extra_lines: z
    .array(
      z
        .string()
        .describe(
          "Another sentence of no more than twenty words, stating what the change does rather than giving a command.",
        ),
    )
    // The phrase ‘Never none’ matters: with ‘Between one and five’ alone, GPT-6 Luna returned no sentences for 11 of 45
    // small commits in October 2026, against none of 45 with this wording or with a floor of two
    .describe("At least one and at most five sentences, never none, giving more information about the changes."),
})

export type GitMessageSchema = z.infer<typeof git_message_schema>

export function git_message_schema_format(git_message_object: GitMessageSchema): string {
  return [
    git_message_object.summary_line,
    EMPTY, // Empty line
    ...git_message_object.extra_lines.map((line) => (line.startsWith("- ") ? line : `- ${line}`)),
  ].join(LF)
}
