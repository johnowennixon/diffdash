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
})

describe("secret_check_redact", () => {
  test("replaces a detected token with REDACTED", () => {
    const token = "ghp_" + "a".repeat(30)
    const identified = secret_check_identify(`key=${token}`)
    const redacted = secret_check_redact({identified})
    expect(redacted.text).toBe("key=REDACTED\n")
    expect(redacted.redactions).toEqual([token])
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
