import {describe, expect, test} from "#test-harness"

import {ansi_strip} from "../src/lib_ansi.js"
import {
  cli_boolean_always,
  cli_boolean_default,
  cli_integer_default,
  cli_list_append_optional,
  cli_list_positional,
  cli_list_space_optional,
  cli_make_argument_parser,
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

describe("cli_meg_optional with params", () => {
  test("carries the title and description alongside the group", () => {
    const nested = {flag: cli_boolean_always({help: "h"})}
    expect(cli_meg_optional(nested, {title: "t", description: "d"})).toEqual({
      kind: "meg",
      options: {required: false},
      value: nested,
      title: "t",
      description: "d",
    })
  })
})

describe("cli_make_argument_parser", () => {
  const cli_schema = {
    commands: cli_meg_required(
      {
        do_alpha: cli_boolean_always({help: "run alpha"}),
        do_beta: cli_boolean_always({help: "run beta"}),
      },
      {description: "Exactly one of these must be given."},
    ),
    yes: cli_boolean_always({help: "apply changes"}),
    output_format: cli_meg_optional({
      json: cli_boolean_always({help: "write JSON"}),
      yaml: cli_boolean_always({help: "write YAML"}),
    }),
    zone_meg: cli_meg_optional(
      {
        zone_a: cli_boolean_always({help: "in zone A"}),
        zone_b: cli_boolean_always({help: "in zone B"}),
      },
      {title: "availability zone", description: "At most one of these may be given."},
    ),
  }

  function make_help_lines(): Array<string> {
    const parser = cli_make_argument_parser({cli_schema, description: "Test - parser"})
    return ansi_strip(parser.format_help()).split("\n")
  }

  test("heads each group with its key and shows its description", () => {
    const lines = make_help_lines()
    const index = lines.indexOf("commands:")
    expect(index).toBeGreaterThan(-1)
    expect(lines[index + 1]).toBe("  Exactly one of these must be given.")
  })

  test("turns underscores in the key into spaces when there is no title", () => {
    expect(make_help_lines()).toContain("output format:")
  })

  test("prefers the title to the key", () => {
    const lines = make_help_lines()
    expect(lines).toContain("availability zone:")
    expect(lines).not.toContain("zone meg:")
  })

  test("leaves the other options under the default heading", () => {
    const lines = make_help_lines()
    const options_index = lines.indexOf("options:")
    const commands_index = lines.indexOf("commands:")
    const yes_index = lines.findIndex((line) => line.startsWith("  --yes"))
    expect(options_index).toBeGreaterThan(-1)
    expect(yes_index).toBeGreaterThan(options_index)
    expect(yes_index).toBeLessThan(commands_index)
  })

  test("keeps the groups in the usage line", () => {
    const parser = cli_make_argument_parser({cli_schema, description: "Test - parser"})
    const usage = ansi_strip(parser.format_usage()).replaceAll(/\s+/g, " ")
    expect(usage).toContain("(--do-alpha | --do-beta) [--yes] [--json | --yaml] [--zone-a | --zone-b]")
  })

  test("still enforces mutual exclusion", () => {
    const parser = cli_make_argument_parser({cli_schema, description: "Test - parser"})
    parser.exit_on_error = false
    expect(() => parser.parse_args(["--do-alpha", "--do-beta"])).toThrow()
    expect(parser.parse_args(["--do-alpha", "--json"])).toMatchObject({do_alpha: true, json: true})
  })

  test("refuses a group nested inside another", () => {
    const nested_schema = {
      outer: cli_meg_optional({inner: cli_meg_optional({flag: cli_boolean_always({help: "h"})})}),
    }
    expect(() => cli_make_argument_parser({cli_schema: nested_schema, description: "Test"})).toThrow(
      "Cannot nest a mutually exclusive group inside another",
    )
  })
})
