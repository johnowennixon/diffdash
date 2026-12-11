import {describe, expect, test} from "#test-harness"

import {secret_check_identify, secret_check_redact, secret_check_redaction_lines} from "../src/lib_secret_check.js"

describe("secret_check_identify", () => {
  test("collects explicit secret lines", () => {
    const result = secret_check_identify("api_key=value # secret\nplain line")
    expect(result.explicit_secret_lines).toEqual(["api_key=value # secret"])
    expect(result.secret_tokens.size).toBe(0)
  })

  test("detects a github token", () => {
    const token = "ghp_" + "a".repeat(30)
    const result = secret_check_identify(`key=${token}`)
    expect(result.secret_tokens.has(token)).toBe(true)
    expect(result.redactions_per_line.has(0)).toBe(true)
  })

  test("flags a long all-letter run as suspicious", () => {
    const segment = "a".repeat(60)
    const result = secret_check_identify(segment)
    expect(result.suspicious_segments.has(segment)).toBe(true)
  })

  test("does not flag short identifiers", () => {
    const result = secret_check_identify("hello world foo")
    expect(result.suspicious_segments.size).toBe(0)
    expect(result.redactions_per_line.size).toBe(0)
  })

  test("ignores lines explicitly marked not secret", () => {
    const segment = "b".repeat(60)
    const result = secret_check_identify(`${segment} not secret`)
    expect(result.suspicious_segments.size).toBe(0)
  })

  test("ignores lines containing a url", () => {
    const result = secret_check_identify(`https://example.com/${"c".repeat(60)}`)
    expect(result.suspicious_segments.size).toBe(0)
  })

  test("checks a line containing a url only for a Slack webhook", () => {
    const token = "ghp_" + "a".repeat(30)
    const result = secret_check_identify(`https://example.com/?token=${token}`)
    expect(result.secret_tokens.size).toBe(0)
    expect(result.redactions_per_line.size).toBe(0)
  })

  test("detects an sk- key holding a long run without hyphens", () => {
    const token = "sk-proj-" + "a1".repeat(20)
    const result = secret_check_identify(`key=${token}`)
    expect(result.secret_tokens.has(token)).toBe(true)
  })

  test("does not take a hyphenated slug for an sk- key", () => {
    const result = secret_check_identify("see the desk-booking-and-workspace-reservation-guide page")
    expect(result.secret_tokens.size).toBe(0)
  })

  test("ignores a known token on a line explicitly marked not secret", () => {
    const token = "ghp_" + "a".repeat(30)
    const result = secret_check_identify(`key=${token} not secret`)
    expect(result.secret_tokens.size).toBe(0)
  })
})

// Assembled from pieces so that no webhook-shaped literal appears in the source for a push scanner to flag
// eslint-disable-next-line unicorn/no-useless-concat -- the split is the point, as above
const SLACK_WEBHOOK_PREFIX = "https://hooks.slack" + ".com/services/"
const SLACK_WEBHOOK_PATH = ["T" + "0".repeat(10), "B" + "0".repeat(10), "x".repeat(24)].join("/")

describe("secret_check_redact", () => {
  test("replaces a detected token with REDACTED", () => {
    const token = "ghp_" + "a".repeat(30)
    const identified = secret_check_identify(`key=${token}`)
    const redacted = secret_check_redact({identified})
    expect(redacted.text).toBe("key=REDACTED\n")
    expect(redacted.redactions).toEqual([token])
  })

  test("redacts the path of a Slack webhook, keeping its host", () => {
    const identified = secret_check_identify(`  webhook: ${SLACK_WEBHOOK_PREFIX}${SLACK_WEBHOOK_PATH}`)
    const redacted = secret_check_redact({identified})
    expect(redacted.text).toBe(`  webhook: ${SLACK_WEBHOOK_PREFIX}REDACTED\n`)
    expect(redacted.redactions).toEqual([SLACK_WEBHOOK_PATH])
  })

  test("redacts the whole of a line marked secret, keeping its diff prefix and indentation", () => {
    const content = 'password = "correct horse battery staple"  # secret'
    const identified = secret_check_identify(`+    ${content}`)
    const redacted = secret_check_redact({identified})
    expect(redacted.text).toBe("+    REDACTED\n")
    expect(redacted.redactions).toEqual([content])
  })

  test("redacts a context line marked secret", () => {
    const identified = secret_check_identify(" api_key=value // secret\n-plain line")
    const redacted = secret_check_redact({identified})
    expect(redacted.text).toBe(" REDACTED\n-plain line\n")
  })

  test("leaves clean text unchanged", () => {
    const identified = secret_check_identify("hello world")
    const redacted = secret_check_redact({identified})
    expect(redacted.text).toBe("hello world\n")
    expect(redacted.redactions).toEqual([])
  })
})

describe("secret_check_redaction_lines", () => {
  test("returns one quoted line per redaction", () => {
    expect(secret_check_redaction_lines({redactions: ["abcdef", "ghijkl"], list_redactions: true})).toEqual([
      "Redacted: ‘abcdef’",
      "Redacted: ‘ghijkl’",
    ])
  })

  test("truncates a long redaction to the display width", () => {
    const [line] = secret_check_redaction_lines({redactions: ["x".repeat(80)], list_redactions: true})

    expect(line).toBe(`Redacted: ‘${"x".repeat(48)} …’`)
  })

  test("returns no lines when listing is disabled", () => {
    expect(secret_check_redaction_lines({redactions: ["abcdef", "ghijkl"], list_redactions: false})).toEqual([])
  })

  test("returns no lines when there are no redactions", () => {
    expect(secret_check_redaction_lines({redactions: [], list_redactions: true})).toEqual([])
  })
})
