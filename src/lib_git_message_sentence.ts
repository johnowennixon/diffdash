import {
  BACKTICK,
  DOT,
  EXCLAMATION,
  QUESTION,
  QUOTE_DOUBLE,
  QUOTE_SINGLE,
  ROUND_RIGHT,
  SPACE,
  SQUARE_RIGHT,
} from "./lib_char_punctuation.js"
import {RIGHT_DOUBLE_QUOTATION_MARK, RIGHT_SINGLE_QUOTATION_MARK} from "./lib_char_smart.js"

const SENTENCE_ENDS = [DOT, EXCLAMATION, QUESTION]

// A sentence may close a quotation or a bracket after its final mark
const SENTENCE_CLOSERS = [
  RIGHT_DOUBLE_QUOTATION_MARK,
  RIGHT_SINGLE_QUOTATION_MARK,
  QUOTE_DOUBLE,
  QUOTE_SINGLE,
  ROUND_RIGHT,
  SQUARE_RIGHT,
]

const UPPERCASE_REGEXP = /^\p{Lu}$/u

export function git_message_sentence_is_ended(text: string): boolean {
  let end = text.length

  while (end > 0 && SENTENCE_CLOSERS.includes(text.charAt(end - 1))) {
    end--
  }

  return end > 0 && SENTENCE_ENDS.includes(text.charAt(end - 1))
}

// Split at a sentence end followed by a space and a capital letter. Nothing is split inside a backtick code span,
// where a full stop is part of a file name or a value rather than an ending.
export function git_message_sentence_split(text: string): Array<string> {
  const sentences: Array<string> = []

  let start = 0
  let in_code = false
  let index = 0

  while (index < text.length) {
    const char = text.charAt(index)

    if (char === BACKTICK) {
      in_code = !in_code
    } else if (!in_code && SENTENCE_ENDS.includes(char)) {
      let end = index + 1

      while (end < text.length && SENTENCE_CLOSERS.includes(text.charAt(end))) {
        end++
      }

      if (text.charAt(end) === SPACE && UPPERCASE_REGEXP.test(text.charAt(end + 1))) {
        sentences.push(text.slice(start, end))
        start = end + 1
        index = end
      }
    }

    index++
  }

  sentences.push(text.slice(start))

  return sentences
}
