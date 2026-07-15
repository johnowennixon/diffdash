import {describe, expect, test} from "#test-harness"

import {
  cli_boolean_always,
  cli_boolean_default,
  cli_integer_default,
  cli_list_append_optional,
  cli_list_positional,
  cli_list_space_optional,
  cli_meg_optional,
  cli_meg_required,
  cli_string_default,
  cli_string_optional,
  cli_string_positional_required,
  cli_string_required,
} from "../src/lib_cli.js"

describe("cli_string_optional", () => {
  test("builds an optional string with no required flag", () => {
    expect(cli_string_optional({help: "h", metavar: "M"})).toEqual({
      kind: "string",
      options: {help: "h", metavar: "M"},
      value: "",
    })
  })
})

describe("cli_string_required", () => {
  test("marks the option as required", () => {
    expect(cli_string_required({help: "h", metavar: "M"})).toEqual({
      kind: "string",
      options: {help: "h", metavar: "M", required: true},
      value: "",
    })
  })
})

describe("cli_string_default", () => {
  test("carries the default through to the options", () => {
    expect(cli_string_default({help: "h", metavar: "M", default: "d"})).toEqual({
      kind: "string",
      options: {help: "h", metavar: "M", default: "d"},
      value: "",
    })
  })
})

describe("cli_string_positional_required", () => {
  test("flags the option as positional", () => {
    expect(cli_string_positional_required({help: "h", metavar: "M"})).toEqual({
      kind: "string",
      options: {help: "h", metavar: "M", positional: true},
      value: "",
    })
  })
})

describe("cli_integer_default", () => {
  test("builds an integer kind with the default", () => {
    expect(cli_integer_default({help: "h", metavar: "M", default: 5})).toEqual({
      kind: "integer",
      options: {help: "h", metavar: "M", default: 5},
      value: 0,
    })
  })
})

describe("cli_boolean_always", () => {
  test("builds a boolean kind with a false value", () => {
    expect(cli_boolean_always({help: "h"})).toEqual({
      kind: "boolean",
      options: {help: "h"},
      value: false,
    })
  })
})

describe("cli_boolean_default", () => {
  test("carries the boolean default into the options", () => {
    expect(cli_boolean_default({help: "h", default: true})).toEqual({
      kind: "boolean",
      options: {help: "h", default: true},
      value: false,
    })
  })
})

describe("cli_list_positional", () => {
  test("builds a positional list with an empty value", () => {
    expect(cli_list_positional({help: "h"})).toEqual({
      kind: "list_space",
      options: {help: "h", positional: true},
      value: [],
    })
  })
})

describe("cli_list_space_optional", () => {
  test("builds a space-separated optional list that defaults to an empty array", () => {
    expect(cli_list_space_optional({help: "h", metavar: "M"})).toEqual({
      kind: "list_space",
      options: {help: "h", metavar: "M", default: []},
      value: [],
    })
  })
})

describe("cli_list_append_optional", () => {
  test("builds a repeatable list kind that defaults to an empty array", () => {
    expect(cli_list_append_optional({help: "h", metavar: "M"})).toEqual({
      kind: "list_append",
      options: {help: "h", metavar: "M", default: []},
      value: [],
    })
  })
})

describe("cli_meg_optional", () => {
  test("wraps a nested schema as an optional mutually exclusive group", () => {
    const nested = {flag: cli_boolean_always({help: "h"})}
    expect(cli_meg_optional(nested)).toEqual({
      kind: "meg",
      options: {required: false},
      value: nested,
    })
  })
})

describe("cli_meg_required", () => {
  test("wraps a nested schema as a required mutually exclusive group", () => {
    const nested = {flag: cli_boolean_always({help: "h"})}
    expect(cli_meg_required(nested)).toEqual({
      kind: "meg",
      options: {required: true},
      value: nested,
    })
  })
})
