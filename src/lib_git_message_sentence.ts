import {EMPTY} from "./lib_char_empty.js"
import {
  BACKTICK,
  DOT,
  EXCLAMATION,
  QUESTION,
  QUOTE_DOUBLE,
  QUOTE_SINGLE,
  ROUND_LEFT,
  ROUND_RIGHT,
  SPACE,
  SQUARE_LEFT,
  SQUARE_RIGHT,
} from "./lib_char_punctuation.js"
import {
  LEFT_DOUBLE_QUOTATION_MARK,
  LEFT_SINGLE_QUOTATION_MARK,
  RIGHT_DOUBLE_QUOTATION_MARK,
  RIGHT_SINGLE_QUOTATION_MARK,
} from "./lib_char_smart.js"

const SENTENCE_ENDS = [DOT, EXCLAMATION, QUESTION]

// Words whose full stop is part of the word rather than an ending, as in St. John. Keep this list in codepoint order.
const SENTENCE_ABBREVIATIONS = ["Dr", "Mr", "Mrs", "Ms", "Mt", "Prof", "St", "e.g", "i.e", "vs"]

// What may come just before a single quote that opens a quotation, rather than one used as an apostrophe
const SENTENCE_QUOTE_OPENER_BEFORE = [EMPTY, SPACE, ROUND_LEFT, SQUARE_LEFT, LEFT_DOUBLE_QUOTATION_MARK, QUOTE_DOUBLE]

const WORD_CHAR_REGEXP = /^[\p{L}\p{N}]$/u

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

// The quotations open at a point in the text. Straight double quotes can not show which way they face, so they toggle.
type GitMessageSentenceQuotes = {
  double_straight: boolean
  double_smart: number
  single: boolean
}

function git_message_sentence_quotes_open(quotes: GitMessageSentenceQuotes): boolean {
  return quotes.double_straight || quotes.double_smart > 0 || quotes.single
}

// A single quote opens a quotation only at the start of a word and closes one only at the end of a word, so that an
// apostrophe inside a word, as in Notion’s, leaves the quotation state alone
function git_message_sentence_quotes_step({
  quotes,
  text,
  index,
}: {
  quotes: GitMessageSentenceQuotes
  text: string
  index: number
}): void {
  const char = text.charAt(index)
  const before = text.charAt(index - 1)
  const after = text.charAt(index + 1)

  switch (char) {
    case QUOTE_DOUBLE:
      quotes.double_straight = !quotes.double_straight
      break
    case LEFT_DOUBLE_QUOTATION_MARK:
      quotes.double_smart++
      break
    case RIGHT_DOUBLE_QUOTATION_MARK:
      quotes.double_smart = Math.max(0, quotes.double_smart - 1)
      break
    case QUOTE_SINGLE:
    case LEFT_SINGLE_QUOTATION_MARK:
    case RIGHT_SINGLE_QUOTATION_MARK:
      if (quotes.single) {
        if (char !== LEFT_SINGLE_QUOTATION_MARK && before !== SPACE && !WORD_CHAR_REGEXP.test(after)) {
          quotes.single = false
        }
      } else if (
        char !== RIGHT_SINGLE_QUOTATION_MARK &&
        SENTENCE_QUOTE_OPENER_BEFORE.includes(before) &&
        after !== EMPTY &&
        after !== SPACE
      ) {
        quotes.single = true
      }
      break
    default:
      break
  }
}

function git_message_sentence_is_abbreviation({text, index}: {text: string; index: number}): boolean {
  const word_start = text.lastIndexOf(SPACE, index - 1) + 1
  let word = text.slice(word_start, index)

  while (word.length > 0 && !WORD_CHAR_REGEXP.test(word.charAt(0))) {
    word = word.slice(1)
  }

  return SENTENCE_ABBREVIATIONS.includes(word)
}

// Split at a sentence end followed by a space and a capital letter. Nothing is split inside a backtick code span,
// where a full stop is part of a file name or a value rather than an ending, nor inside a quotation that is still open
// once any closing marks after the end are read, nor after an abbreviation. Leaving a sentence unsplit is harmless,
// but a wrong split corrupts the text, so every doubt keeps the text whole.
export function git_message_sentence_split(text: string): Array<string> {
  const sentences: Array<string> = []

  const quotes: GitMessageSentenceQuotes = {double_straight: false, double_smart: 0, single: false}

  let start = 0
  let in_code = false
  let index = 0

  while (index < text.length) {
    const char = text.charAt(index)

    if (char === BACKTICK) {
      in_code = !in_code
    } else if (in_code) {
      // A code span is left whole, quotes included
    } else if (SENTENCE_ENDS.includes(char) && !(char === DOT && git_message_sentence_is_abbreviation({text, index}))) {
      const quotes_after = {...quotes}
      let end = index + 1

      while (end < text.length && SENTENCE_CLOSERS.includes(text.charAt(end))) {
        git_message_sentence_quotes_step({quotes: quotes_after, text, index: end})
        end++
      }

      const is_boundary =
        !git_message_sentence_quotes_open(quotes_after) &&
        text.charAt(end) === SPACE &&
        UPPERCASE_REGEXP.test(text.charAt(end + 1))

      if (is_boundary) {
        sentences.push(text.slice(start, end))
        Object.assign(quotes, quotes_after)
        start = end + 1
        index = end
      }
    } else {
      git_message_sentence_quotes_step({quotes, text, index})
    }

    index++
  }

  sentences.push(text.slice(start))

  return sentences
}
