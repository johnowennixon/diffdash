import {ArgumentParser} from "argparse"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {ansi_strip} from "../src/lib_ansi.js"
import {
  cli_boolean_always,
  cli_boolean_default,
  cli_fill_paragraphs,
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

  test("merges repeated occurrences of a space-separated list option in the order given", () => {
    const parser = cli_make_argument_parser({
      cli_schema: {names: cli_list_space_optional({help: "h", metavar: "NAME"})},
      description: "Test",
    })
    expect(parser.parse_args(["--names", "a", "b", "--names", "c"])).toEqual({names: ["a", "b", "c"]})
  })

  test("keeps a space-separated list option that is not given as an empty list", () => {
    const parser = cli_make_argument_parser({
      cli_schema: {names: cli_list_space_optional({help: "h", metavar: "NAME"})},
      description: "Test",
    })
    expect(parser.parse_args([])).toEqual({names: []})
  })

  test("leaves the default list unchanged after a parse", () => {
    const names = cli_list_space_optional({help: "h", metavar: "NAME"})
    const parser = cli_make_argument_parser({cli_schema: {names}, description: "Test"})
    parser.parse_args(["--names", "a"])
    expect(parser.parse_args([])).toEqual({names: []})
    expect(names.options.default).toEqual([])
  })

  test("still collects a positional list", () => {
    const parser = cli_make_argument_parser({
      cli_schema: {paths: cli_list_positional({help: "h"})},
      description: "Test",
    })
    expect(parser.parse_args(["a", "b"])).toEqual({paths: ["a", "b"]})
  })

  test("refuses a space-separated list option alongside a positional argument", () => {
    const schema = {
      names: cli_list_space_optional({help: "h", metavar: "NAME"}),
      path: cli_string_positional_required({help: "h", metavar: "PATH"}),
    }
    expect(() => cli_make_argument_parser({cli_schema: schema, description: "Test"})).toThrow(
      "The space-separated list option ‘--names’ would consume the positional arguments ‘path’",
    )
  })

  test("refuses a space-separated list option inside a group alongside a positional list", () => {
    const schema = {
      choice: cli_meg_optional({names: cli_list_space_optional({help: "h", metavar: "NAME"})}),
      paths: cli_list_positional({help: "h"}),
    }
    expect(() => cli_make_argument_parser({cli_schema: schema, description: "Test"})).toThrow(
      "The space-separated list option ‘--names’ would consume the positional arguments ‘paths’",
    )
  })

  test("accepts a repeatable list option alongside a positional argument", () => {
    const schema = {
      names: cli_list_append_optional({help: "h", metavar: "NAME"}),
      path: cli_string_positional_required({help: "h", metavar: "PATH"}),
    }
    const parser = cli_make_argument_parser({cli_schema: schema, description: "Test"})
    expect(parser.parse_args(["--names", "a", "p", "--names", "b"])).toEqual({names: ["a", "b"], path: "p"})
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

function fill_prose(prose: string): string {
  return `<${prose}>`
}

describe("cli_fill_paragraphs", () => {
  test("joins a run of prose lines and fills it as one paragraph", () => {
    expect(cli_fill_paragraphs({text: "one\ntwo", indent: "", fill_prose})).toBe("<one two>")
  })

  test("separates paragraphs with a single blank line, however many were written", () => {
    expect(cli_fill_paragraphs({text: "one\n\n\n\ntwo", indent: "", fill_prose})).toBe("<one>\n\n<two>")
  })

  test("keeps indented lines as written, behind the section indent", () => {
    const text = "Examples:\n  prog --alpha\n  prog --beta"
    expect(cli_fill_paragraphs({text, indent: "  ", fill_prose})).toBe("<Examples:>\n    prog --alpha\n    prog --beta")
  })

  test("drops blank lines at either end", () => {
    expect(cli_fill_paragraphs({text: "\n\none\n\n", indent: "", fill_prose})).toBe("<one>")
  })
})

// argparse reads the help width from this, so pinning it makes the wrapping the same on every terminal
const COLUMNS = "COLUMNS"

describe("cli_make_argument_parser with an epilogue", () => {
  let columns_saved: string | undefined

  beforeAll(() => {
    columns_saved = process.env[COLUMNS]
    process.env[COLUMNS] = "52"
  })

  afterAll(() => {
    if (columns_saved === undefined) {
      delete process.env[COLUMNS]
    } else {
      process.env[COLUMNS] = columns_saved
    }
  })

  const cli_schema = {
    commands: cli_meg_required(
      {do_alpha: cli_boolean_always({help: "run alpha"})},
      {description: "This must be given, as it is the only command so far, and this sentence is long enough to wrap."},
    ),
  }

  const epilogue = `The first paragraph is long enough that it has to be wrapped onto more than one line at this width.

The second paragraph stands apart.

Examples:
  demo --do-alpha --with-a-very-long-option-that-must-never-be-wrapped`

  function make_help(): string {
    const parser = cli_make_argument_parser({cli_schema, description: "Test - parser", epilogue})
    parser.color = false
    return parser.format_help()
  }

  test("wraps each epilogue paragraph to the width and keeps the blank lines between them", () => {
    const help = make_help()
    expect(help).toContain(
      "The first paragraph is long enough that it has to\nbe wrapped onto more than one line at this width.\n\nThe second paragraph stands apart.\n\nExamples:\n",
    )
  })

  test("keeps an indented example line whole, however long", () => {
    expect(make_help()).toContain("\n  demo --do-alpha --with-a-very-long-option-that-must-never-be-wrapped\n")
  })

  test("puts the epilogue after the group sections", () => {
    const help = make_help()
    expect(help.indexOf("commands:")).toBeLessThan(help.indexOf("The first paragraph"))
  })

  test("still wraps a group description within its section indent", () => {
    expect(make_help()).toContain(
      "commands:\n  This must be given, as it is the only command\n  so far, and this sentence is long enough to\n  wrap.\n",
    )
  })

  test("renders a one-line description exactly as argparse’s own formatter does", () => {
    const description = "A one-line description that is long enough to need wrapping at this width."
    const ours = cli_make_argument_parser({cli_schema: {}, description})
    const theirs = new ArgumentParser({prog: ours.prog, description, allow_abbrev: false})
    ours.color = false
    theirs.color = false
    expect(ours.format_help()).toBe(theirs.format_help())
  })
})
