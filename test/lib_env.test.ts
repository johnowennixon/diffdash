import {describe, expect, test} from "#test-harness"

import {env_get_empty, env_get_substitute, env_is_set} from "../src/lib_env.js"

const ABSENT_KEY = "JET_TEST_DEFINITELY_ABSENT_KEY_9f3c2a"

describe("env_is_set", () => {
  test("is false when the key is absent", () => {
    expect(env_is_set(ABSENT_KEY)).toBe(false)
  })

  test("is true when the key is present", () => {
    expect(env_is_set("PATH")).toBe(true)
  })
})

describe("env_get_substitute", () => {
  test("returns the substitute when the key is absent", () => {
    expect(env_get_substitute(ABSENT_KEY, "fallback")).toBe("fallback")
  })

  test("returns the actual value when the key is present", () => {
    expect(env_get_substitute("PATH", "fallback")).toBe(process.env["PATH"] ?? "fallback")
  })
})

describe("env_get_empty", () => {
  test("returns the empty string when the key is absent", () => {
    expect(env_get_empty(ABSENT_KEY)).toBe("")
  })
})
