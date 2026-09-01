import {input as inquirer_input} from "@inquirer/prompts"

import {abort_with_error} from "./lib_abort.js"

export async function tui_confirm({
  question,
  default: default_value,
  style_message,
}: {
  question: string
  default?: boolean
  style_message?: (text: string) => string
}): Promise<boolean> {
  if (!process.stdin.isTTY) {
    abort_with_error("Stream stdin is not interactive - please run from a terminal")
  }

  const result = await inquirer_input({
    message: question,
    default: default_value === undefined ? undefined : default_value ? "Yes" : "No",
    validate: (text: string) => {
      const cleaned = text.trim().toLowerCase()
      if (["y", "yes", "n", "no"].includes(cleaned)) {
        return true
      }
      return "Please enter Yes or No"
    },
    transformer: (text: string, {isFinal: is_final}: {isFinal: boolean}) => {
      const cleaned = text.trim().toLowerCase()
      return is_final ? (cleaned === "y" || cleaned === "yes" ? "Yes" : "No") : text
    },
    // The style key is omitted rather than set to undefined, because inquirer calls
    // whatever it finds there and a present-but-undefined message styler throws.
    theme: {
      prefix: {idle: undefined, done: undefined},
      ...(style_message === undefined ? {} : {style: {message: style_message}}),
    },
  })

  return result.trim().toLowerCase() === "y" || result.trim().toLowerCase() === "yes"
}
