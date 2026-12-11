import {anyOf, createRegExp, digit, global, letter, oneOrMore} from "magic-regexp"

import {ansi_blue} from "./lib_ansi.js"
import {EMPTY} from "./lib_char_empty.js"
import {tell_warning} from "./lib_tell.js"
import {text_join_lines, text_split_lines} from "./lib_text.js"
import {tui_confirm} from "./lib_tui_confirm.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"
import {tui_truncate_ellipsis} from "./lib_tui_truncate.js"

export type SecretCheckIdentifyResult = {
  lines: Array<string>
  explicit_secret_lines: Array<string>
  secret_tokens: Set<string>
  suspicious_segments: Set<string>
  redactions_per_line: Map<number, Array<[number, number]>>
}

export type SecretCheckRedactResult = {
  text: string
  redactions: Array<string>
}

export const SECRET_CHECK_REDACTED = "REDACTED"

const REDACTION_DISPLAY_WIDTH = 50

const SUSPICIOUS_SEGMENT_MIN_LENGTH = 20

const ALL_LETTER_IDENTIFIER_MAX_LENGTH = 48

const NOT_SECRET_LINE_INCLUDES: Array<string> = ["http://", "https://"]

const regexp_segment_global = createRegExp(oneOrMore(anyOf(letter, digit)), [global])

const regexp_identifier_exactly = createRegExp(
  anyOf(
    oneOrMore(letter),
    oneOrMore(letter).and(oneOrMore(digit)),
    oneOrMore(letter).and(oneOrMore(digit)).and(oneOrMore(letter)),
    oneOrMore(letter).and(oneOrMore(digit)).and(oneOrMore(letter)).and(oneOrMore(digit)),
    oneOrMore(digit),
  )
    .at.lineStart()
    .at.lineEnd(),
)

const regexp_all_letters_exactly = /^[A-Za-z]+$/

// A diff line’s leading ‘+’, ‘-’ or space, and any indentation after it
const regexp_line_lead = /^[ \t+-]*/

const REGEXP_SLACK_WEBHOOK_PATH = /(?<=hooks\.slack\.com\/services\/)[A-Za-z0-9/]{20,}/g

const SECRET_TOKEN_REGEXPS: Array<RegExp> = [
  /ghp_[A-Za-z0-9]{30,}/g, // GitHub Personal Access Token
  /glpat-[A-Za-z0-9]{20,}/g, // GitLab Personal Access Token
  // Secret Key, which must hold a run of 20 without a hyphen, so that a hyphenated slug such as ‘task-…’ is not taken
  // for one
  /sk-(?=[A-Za-z0-9-]*[A-Za-z0-9]{20})[A-Za-z0-9-]{30,}/g,
  /sk_[A-Za-z0-9]{30,}/g, // Secret Key
  /sk_test_[A-Za-z0-9]{30,}/g, // Secret Key (test)
  /whsec_[A-Za-z0-9]{30,}/g, // WebHook Secret key
  /xox[a-z]-[A-Za-z0-9-]{27,}/g, // Slack Access Token
  REGEXP_SLACK_WEBHOOK_PATH, // Slack Webhook path, which is the whole credential
]

// A line holding a URL is otherwise exempt, since paths and slugs resemble secrets, so only the patterns that can
// not occur by chance in a URL are applied to it
const URL_SECRET_TOKEN_REGEXPS: Array<RegExp> = [REGEXP_SLACK_WEBHOOK_PATH]

function is_explicit_secret_line(line: string): boolean {
  return line.endsWith(" # secret") || line.endsWith(" // secret")
}

function is_explicit_not_secret_line(line: string): boolean {
  return line.endsWith(" not secret")
}

function is_url_line(line: string): boolean {
  for (const include of NOT_SECRET_LINE_INCLUDES) {
    if (line.includes(include)) {
      return true
    }
  }

  return false
}

function is_suspicious_segment(segment: string, not_secret_segments: Set<string>): boolean {
  if (not_secret_segments.has(segment)) {
    return false
  }

  // Real identifiers cap at around 48 chars; longer all-letter runs are likely encoded data.
  if (segment.length > ALL_LETTER_IDENTIFIER_MAX_LENGTH && regexp_all_letters_exactly.test(segment)) {
    return true
  }

  if (regexp_identifier_exactly.test(segment)) {
    return false
  }

  return segment.length >= SUSPICIOUS_SEGMENT_MIN_LENGTH
}

function merge_ranges(ranges: Array<[number, number]>): Array<[number, number]> {
  if (ranges.length <= 1) {
    return ranges
  }

  ranges.sort((a, b) => a[0] - b[0])

  const merged: Array<[number, number]> = []

  for (const range of ranges) {
    const [start, length] = range
    const last = merged.at(-1)
    // Ranges that merely touch are merged too, so a run of them redacts to one marker rather than several
    if (last && start <= last[0] + last[1]) {
      last[1] = Math.max(last[1], start + length - last[0])
      continue
    }
    merged.push([start, length])
  }

  return merged
}

export function secret_check_identify(text: string): SecretCheckIdentifyResult {
  const lines = text_split_lines(text)

  const explicit_secret_lines: Array<string> = []
  const secret_tokens: Set<string> = new Set()
  const suspicious_segments: Set<string> = new Set()
  const not_secret_segments: Set<string> = new Set()
  const not_secret_line_indices: Set<number> = new Set()
  const redactions_per_line: Map<number, Array<[number, number]>> = new Map()

  for (const [i, line] of lines.entries()) {
    if (!is_explicit_not_secret_line(line) && !is_url_line(line)) {
      continue
    }

    not_secret_line_indices.add(i)

    const segments = line.match(regexp_segment_global)
    if (!segments) {
      continue
    }

    for (const segment of segments) {
      not_secret_segments.add(segment)
    }
  }

  for (const [i, line] of lines.entries()) {
    if (is_explicit_secret_line(line)) {
      explicit_secret_lines.push(line)
      // The secret on a marked line can take any shape, so everything after the line’s lead is redacted
      const lead_length = regexp_line_lead.exec(line)?.[0].length ?? 0
      redactions_per_line.set(i, [[lead_length, line.length - lead_length]])
      continue
    }

    if (is_explicit_not_secret_line(line)) {
      continue
    }

    const ranges: Array<[number, number]> = []

    const is_url = not_secret_line_indices.has(i)

    for (const re of is_url ? URL_SECRET_TOKEN_REGEXPS : SECRET_TOKEN_REGEXPS) {
      for (const m of line.matchAll(re)) {
        // m is a RegExpExecArray: m[0] is the full match (string), m.index is its offset (number).
        const matched = m[0]
        secret_tokens.add(matched)
        ranges.push([m.index, matched.length])
      }
    }

    // The guesswork on long segments is skipped for a URL line, since paths and hashes look like secrets
    const segment_matches = is_url ? [] : line.matchAll(regexp_segment_global)

    for (const m of segment_matches) {
      const segment = m[0]
      if (segment === undefined || m.index === undefined) {
        continue
      }
      if (is_suspicious_segment(segment, not_secret_segments)) {
        suspicious_segments.add(segment)
        ranges.push([m.index, segment.length])
      }
    }

    const merged = merge_ranges(ranges)
    if (merged.length > 0) {
      redactions_per_line.set(i, merged)
    }
  }

  return {lines, explicit_secret_lines, secret_tokens, suspicious_segments, redactions_per_line}
}

export async function secret_check_approve({
  identified,
  interactive,
}: {
  identified: SecretCheckIdentifyResult
  interactive: boolean
}): Promise<void> {
  const {explicit_secret_lines, secret_tokens, suspicious_segments} = identified

  for (const line of explicit_secret_lines) {
    tell_warning(`Secret detected: ${qss(line.trim())}`)
  }

  for (const token of secret_tokens) {
    tell_warning(`Secret detected: ${qss(token)}`)
  }

  if (explicit_secret_lines.length > 0 || secret_tokens.size > 0) {
    throw new Error("Secret(s) detected")
  }

  if (suspicious_segments.size === 0) {
    return
  }

  for (const segment of suspicious_segments) {
    tell_warning(`Possible secret: ${qss(segment)}`)
  }

  if (!interactive || !process.stdin.isTTY) {
    throw new Error("Possible secret(s) detected")
  }

  const confirmed_any_secret = await tui_confirm({
    question: "Are any of these secrets?",
    default: false,
    style_message: ansi_blue,
  })

  if (confirmed_any_secret) {
    throw new Error("Secret(s) detected")
  }
}

export function secret_check_redact({identified}: {identified: SecretCheckIdentifyResult}): SecretCheckRedactResult {
  const {lines, redactions_per_line} = identified

  const redactions: Array<string> = []

  const redacted_lines = lines.map((line, i) => {
    const ranges = redactions_per_line.get(i)
    if (!ranges) {
      return line
    }

    // Ranges arrive sorted and non-overlapping from merge_ranges, so we can rebuild the line in a single
    // forward pass. Rebuilding with repeated slice/concat would be quadratic on lines with many ranges.
    const pieces: Array<string> = []
    let cursor = 0

    for (const [start, length] of ranges) {
      redactions.push(line.slice(start, start + length))
      pieces.push(line.slice(cursor, start), SECRET_CHECK_REDACTED)
      cursor = start + length
    }

    pieces.push(line.slice(cursor))

    return pieces.join(EMPTY)
  })

  return {text: text_join_lines(redacted_lines), redactions}
}

export function secret_check_redaction_lines({
  redactions,
  list_redactions,
}: {
  redactions: Array<string>
  list_redactions: boolean
}): Array<string> {
  if (!list_redactions) {
    return []
  }

  return redactions.map(
    (substring) => `Redacted: ${qss(tui_truncate_ellipsis({width: REDACTION_DISPLAY_WIDTH, text: substring}))}`,
  )
}
