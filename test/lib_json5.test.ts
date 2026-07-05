import {describe, expect, test} from "#test-harness"

import {json5_parse} from "../src/lib_json5.js"

describe("json5_parse", () => {
  test("parses standard JSON", () => {
    expect(json5_parse('{"a":1,"b":[2,3]}')).toEqual({a: 1, b: [2, 3]})
  })

  test("parses JSON5 with unquoted keys and trailing commas", () => {
    expect(json5_parse("{a: 1, b: 2,}")).toEqual({a: 1, b: 2})
  })

  test("parses JSON5 with single-quoted strings and comments", () => {
    expect(json5_parse("{name: 'foo' /* note */}")).toEqual({name: "foo"})
  })

  test("parses a bare number", () => {
    expect(json5_parse("42")).toBe(42)
  })
})
