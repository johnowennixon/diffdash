import {describe, expect, test} from "#test-harness"

import {diffdash_llm_model_choices, diffdash_llm_model_default} from "../src/lib_diffdash_llm.js"

describe("diffdash_llm_model_default", () => {
  // The CLI offers the choices and defaults to this, so a default missing from the list would be refused
  test("is one of the models on offer", () => {
    expect(diffdash_llm_model_choices).toContain(diffdash_llm_model_default)
  })
})

describe("diffdash_llm_model_choices", () => {
  test("offers each model once", () => {
    expect(new Set(diffdash_llm_model_choices).size).toBe(diffdash_llm_model_choices.length)
  })
})
