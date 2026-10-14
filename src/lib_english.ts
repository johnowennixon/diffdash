import {abort_with_error} from "./lib_abort.js"
import {DOT, SPACE} from "./lib_char_punctuation.js"

export function english_text_from_sentences(sentences: Array<string>): string {
  for (const sentence of sentences) {
    if (!sentence.endsWith(DOT)) {
      abort_with_error("Invalid sentence (missing full stop): " + sentence)
    }
    if (sentence.slice(0, -1).includes(DOT)) {
      abort_with_error("Invalid sentence (extra full stop): " + sentence)
    }
  }
  return sentences.join(SPACE)
}

export function english_plural(noun: string): string {
  if (noun.endsWith("ss")) {
    return noun + "es"
  }
  if (noun.endsWith("us")) {
    return noun + "es"
  }
  // A sibilant ending needs the extra syllable “es” to be pronounceable, the same reason “ss” does above
  if (noun.endsWith("x") || noun.endsWith("ch") || noun.endsWith("sh")) {
    return noun + "es"
  }
  // A lone z doubles before that ending, so “quiz” becomes “quizzes” while “buzz” already has its pair
  if (noun.endsWith("zz")) {
    return noun + "es"
  }
  if (noun.endsWith("z")) {
    return noun + "zes"
  }
  if (noun.endsWith("s")) {
    return noun
  }
  // for Kubernetes CRD K8sHttpsOnly ...
  if (noun.endsWith("nly")) {
    return noun + "s"
  }
  if (noun.endsWith("y")) {
    if (!"aeiou".includes(noun.slice(-2, -1))) {
      return noun.slice(0, -1) + "ies"
    }
  }
  return noun + "s"
}

// The noun as a count of it reads: singular for exactly one, plural for any other count, including none.
export function english_plural_for_count(noun: string, count: number): string {
  return count === 1 ? noun : english_plural(noun)
}

export function english_count(noun: string, count: number): string {
  return `${count} ${english_plural_for_count(noun, count)}`
}
