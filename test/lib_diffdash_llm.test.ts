import {afterEach, describe, expect, test} from "#test-harness"

import {diffdash_llm_model_choices, diffdash_llm_model_default_get} from "../src/lib_diffdash_llm.js"

const ENV_KEY = "DIFFDASH_LLM_MODEL"

const original = process.env[ENV_KEY]

afterEach(() => {
  if (original === undefined) {
    delete process.env[ENV_KEY]
  } else {
    process.env[ENV_KEY] = original
  }
})

describe("diffdash_llm_model_default_get", () => {
  // The CLI offers the choices and defaults to this, so a default missing from the list would be refused
  test("is one of the models on offer", () => {
    delete process.env[ENV_KEY]

    expect(diffdash_llm_model_choices).toContain(diffdash_llm_model_default_get(undefined).value)
  })

  // A config file’s env entries are applied after this module loads, so the variable must be read when asked for
  test("honours the environment variable when it is set after loading", () => {
    process.env[ENV_KEY] = "gemini-3.5-flash-lite"

    expect(diffdash_llm_model_default_get(undefined)).toEqual({value: "gemini-3.5-flash-lite", source: ENV_KEY})
  })
})

describe("diffdash_llm_model_choices", () => {
  test("offers each model once", () => {
    expect(new Set(diffdash_llm_model_choices).size).toBe(diffdash_llm_model_choices.length)
  })
})
