import {spawnSync} from "node:child_process"

import {describe, expect, test} from "#test-harness"

import {arg_convert_quote_shell, arg_convert_to_string, arg_convert_to_vector} from "../src/lib_arg_convert.js"

describe("arg_convert_to_string", () => {
  test("returns a string argument unchanged", () => {
    expect(arg_convert_to_string("one two")).toBe("one two")
  })

  test("joins a vector argument with a single space", () => {
    expect(arg_convert_to_string(["one", "two", "three"])).toBe("one two three")
  })

  test("returns empty string for an empty vector", () => {
    expect(arg_convert_to_string([])).toBe("")
  })
})

describe("arg_convert_to_vector", () => {
  test("returns a vector argument unchanged", () => {
    expect(arg_convert_to_vector(["a", "b"])).toEqual(["a", "b"])
  })

  test("splits a string argument on spaces", () => {
    expect(arg_convert_to_vector("a b c")).toEqual(["a", "b", "c"])
  })

  test("returns a single element for a string with no spaces", () => {
    expect(arg_convert_to_vector("solo")).toEqual(["solo"])
  })
})

describe("arg_convert_quote_shell", () => {
  // Each value must reach the command exactly as it was, however hostile to a shell
  test("passes awkward values through a shell unchanged", () => {
    const values = ["plain", "with space", "it's", "a;b", "$HOME", "`date`", "*", "", "'", String.raw`back\slash`]

    for (const value of values) {
      const result = spawnSync("sh", ["-c", `printf '%s' ${arg_convert_quote_shell(value)}`], {encoding: "utf8"})

      expect(result.stdout).toBe(value)
    }
  })
})
