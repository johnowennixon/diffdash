import {ArgumentParser} from "argparse"

import {afterAll, beforeAll, describe, expect, test} from "#test-harness"

import {ansi_strip} from "../src/lib_ansi.js"
import {
  cli_boolean_always,
  cli_boolean_default,
  cli_choice_optional,
  cli_fill_paragraphs,
  cli_group_optional,
  cli_group_required,
  cli_help_width_choose,
  cli_integer_default,
  cli_list_append_optional,
  cli_list_positional,
  cli_list_space_optional,
  cli_make_argument_parser,
  cli_meg_optional,
  cli_meg_required,
  cli_program_name,
  cli_split_command,
  cli_string_default,
  cli_string_optional,
  cli_string_positional_optional,
  cli_string_positional_required,
  cli_string_required,
  cli_wrap_command,
} from "../src/lib_cli.js"

// A command has no extension, while its program runs as src/<name>.ts through its shim and as dist/src/<name>.js
// from the tests, so the help and errors would otherwise name a command that does not exist
describe("cli_program_name", () => {
  test("drops the extension of a source run through its shim", () => {
    expect(cli_program_name("/home/someone/jet/src/jn_node_bin.ts")).toBe("jn_node_bin")
  })

  test("drops the extension of a built program", () => {
    expect(cli_program_name("/home/someone/jet/dist/src/jn_node_bin.js")).toBe("jn_node_bin")
  })

  test("keeps a name that has no extension, or another one", () => {
    expect(cli_program_name("/usr/local/bin/diffdash")).toBe("diffdash")
    expect(cli_program_name("/home/someone/jep/src/cg_test_weather.py")).toBe("cg_test_weather.py")
  })
})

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

// A parser that throws on a refused parse rather than printing the error and exiting
function make_parser_raising(cli_schema: Parameters<typeof cli_make_argument_parser>[0]["cli_schema"]): ArgumentParser {
  const parser = cli_make_argument_parser({cli_schema, description: "Test - parser"})
  parser.exit_on_error = false
  return parser
}

describe("cli_group_optional", () => {
  test("wraps a nested schema as an optional group with its description", () => {
    const nested = {flag: cli_boolean_always({help: "h"})}
    expect(cli_group_optional(nested, {description: "d"})).toEqual({
      kind: "group",
      options: {required: false},
      value: nested,
      description: "d",
    })
  })
})

describe("cli_group_required", () => {
  test("wraps a nested schema as a required group with its description", () => {
    const nested = {flag: cli_boolean_always({help: "h"})}
    expect(cli_group_required(nested, {description: "d"})).toEqual({
      kind: "group",
      options: {required: true},
      value: nested,
      description: "d",
    })
  })
})

describe("cli_make_argument_parser with a required group", () => {
  const cli_schema = {
    targets: cli_group_required(
      {
        alpha: cli_boolean_always({help: "target alpha"}),
        name: cli_string_default({help: "a name", metavar: "NAME", default: "anon"}),
        tags: cli_list_space_optional({help: "tags", metavar: "TAG"}),
      },
      {description: "At least one of these must be given."},
    ),
    yes: cli_boolean_always({help: "apply changes"}),
  }

  function make_parser(): ArgumentParser {
    return make_parser_raising(cli_schema)
  }

  test("refuses a parse in which no member was given", () => {
    expect(() => make_parser().parse_args(["--yes"])).toThrow(
      "at least one of the arguments --alpha --name --tags is required",
    )
  })

  test("accepts any one member", () => {
    expect(make_parser().parse_args(["--alpha"])).toMatchObject({alpha: true})
    expect(make_parser().parse_args(["--tags", "t"])).toMatchObject({tags: ["t"]})
  })

  test("counts a member given its default value as given", () => {
    expect(make_parser().parse_args(["--name", "anon"])).toMatchObject({name: "anon"})
  })

  test("refuses a positional argument in a required group", () => {
    const schema = {
      targets: cli_group_required(
        {path: cli_string_positional_optional({help: "h", metavar: "PATH"})},
        {description: "d"},
      ),
    }
    expect(() => cli_make_argument_parser({cli_schema: schema, description: "Test"})).toThrow(
      "Cannot put the positional argument ‘path’ in a required group",
    )
  })
})

describe("cli_make_argument_parser with an optional group", () => {
  const cli_schema = {
    yes: cli_boolean_always({help: "apply changes"}),
    targets: cli_group_optional(
      {
        alpha: cli_boolean_always({help: "target alpha"}),
        beta: cli_boolean_always({help: "target beta"}),
        name: cli_string_optional({help: "a name"}),
      },
      {description: "Any number of these may be given."},
    ),
    output_kind: cli_group_optional(
      {json: cli_boolean_always({help: "write JSON"})},
      {title: "output", description: "d"},
    ),
  }

  function make_parser(): ArgumentParser {
    return make_parser_raising(cli_schema)
  }

  function make_help_lines(): Array<string> {
    return ansi_strip(make_parser().format_help()).split("\n")
  }

  test("heads the group with its key and shows its description", () => {
    const lines = make_help_lines()
    const index = lines.indexOf("targets:")
    expect(index).toBeGreaterThan(-1)
    expect(lines[index + 1]).toBe("  Any number of these may be given.")
    expect(lines.findIndex((line) => line.startsWith("  --alpha"))).toBeGreaterThan(index)
  })

  test("prefers the title to the key", () => {
    const lines = make_help_lines()
    expect(lines).toContain("output:")
    expect(lines).not.toContain("output kind:")
  })

  test("lets members of the group be given together", () => {
    expect(make_parser().parse_args(["--alpha", "--beta", "--name", "n"])).toEqual({
      yes: false,
      alpha: true,
      beta: true,
      name: "n",
      json: false,
    })
  })

  test("accepts a parse in which no member was given", () => {
    expect(make_parser().parse_args(["--yes"])).toMatchObject({yes: true, alpha: false, beta: false})
  })

  test("still refuses a member given twice", () => {
    expect(() => make_parser().parse_args(["--alpha", "--alpha"])).toThrow("argument --alpha: may be given only once")
  })

  test("refuses a group nested inside a group", () => {
    const nested_schema = {
      outer: cli_group_optional({inner: cli_group_required({}, {description: "d"})}, {description: "d"}),
    }
    expect(() => cli_make_argument_parser({cli_schema: nested_schema, description: "Test"})).toThrow(
      "Cannot nest a group inside another",
    )
  })

  test("refuses a space-separated list option inside a group alongside a positional argument", () => {
    const schema = {
      choice: cli_group_optional({names: cli_list_space_optional({help: "h", metavar: "NAME"})}, {description: "d"}),
      path: cli_string_positional_required({help: "h", metavar: "PATH"}),
    }
    expect(() => cli_make_argument_parser({cli_schema: schema, description: "Test"})).toThrow(
      "The space-separated list option ‘--names’ would consume the positional arguments ‘path’",
    )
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

  test("refuses a command given twice", () => {
    const parser = cli_make_argument_parser({cli_schema, description: "Test - parser"})
    parser.exit_on_error = false
    expect(() => parser.parse_args(["--do-alpha", "--do-alpha"])).toThrow("argument --do-alpha: may be given only once")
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

describe("cli_make_argument_parser with options given once", () => {
  const cli_schema = {
    path: cli_string_optional({help: "h"}),
    name: cli_string_default({help: "h", metavar: "NAME", default: "anon"}),
    count: cli_integer_default({help: "h", metavar: "N", default: 1}),
    colour: cli_choice_optional<"red" | "blue">({help: "h", choices: ["red", "blue"]}),
    yes: cli_boolean_always({help: "h"}),
    target: cli_string_positional_optional({help: "h", metavar: "TARGET"}),
  }

  function make_parser(): ArgumentParser {
    const parser = cli_make_argument_parser({cli_schema, description: "Test"})
    parser.exit_on_error = false
    return parser
  }

  test("keeps the defaults when nothing is given", () => {
    expect(make_parser().parse_args([])).toEqual({
      path: undefined,
      name: "anon",
      count: 1,
      colour: undefined,
      yes: false,
      target: undefined,
    })
  })

  test("stores each option given once", () => {
    const args = ["--path", "a", "--name=b", "--count", "3", "--colour", "blue", "--yes", "t"]
    expect(make_parser().parse_args(args)).toEqual({
      path: "a",
      name: "b",
      count: 3,
      colour: "blue",
      yes: true,
      target: "t",
    })
  })

  test("still converts and checks values", () => {
    expect(() => make_parser().parse_args(["--count", "x"])).toThrow("argument --count: invalid")
    expect(() => make_parser().parse_args(["--colour", "green"])).toThrow("argument --colour: invalid choice")
  })

  test.each([
    ["a string option", ["--path", "a", "--path", "b"], "--path"],
    ["a string option written with an equals sign", ["--path=a", "--path", "b"], "--path"],
    ["a string option with a default", ["--name", "a", "--name", "b"], "--name"],
    ["an integer option", ["--count", "1", "--count", "2"], "--count"],
    ["a choice option", ["--colour", "red", "--colour", "red"], "--colour"],
    ["a boolean option", ["--yes", "--yes"], "--yes"],
  ])("refuses %s given twice", (_label, args, option) => {
    expect(() => make_parser().parse_args(args)).toThrow(`argument ${option}: may be given only once`)
  })

  test("keeps one parse from seeing the options of another", () => {
    const parser = make_parser()
    expect(parser.parse_args(["--path", "a", "--yes"])).toMatchObject({path: "a", yes: true})
    expect(parser.parse_args(["--path", "b", "--yes"])).toMatchObject({path: "b", yes: true})
  })
})

function fill_prose(prose: string): string {
  return `<${prose}>`
}

describe("cli_fill_paragraphs", () => {
  test("joins a run of prose lines and fills it as one paragraph", () => {
    expect(cli_fill_paragraphs({text: "one\ntwo", width: 80, indent: "", fill_prose})).toBe("<one two>")
  })

  test("separates paragraphs with a single blank line, however many were written", () => {
    expect(cli_fill_paragraphs({text: "one\n\n\n\ntwo", width: 80, indent: "", fill_prose})).toBe("<one>\n\n<two>")
  })

  test("keeps indented lines as written, behind the section indent", () => {
    const text = "Examples:\n  prog --alpha\n  prog --beta"
    expect(cli_fill_paragraphs({text, width: 80, indent: "  ", fill_prose})).toBe(
      "<Examples:>\n    prog --alpha\n    prog --beta",
    )
  })

  test("drops blank lines at either end", () => {
    expect(cli_fill_paragraphs({text: "\n\none\n\n", width: 80, indent: "", fill_prose})).toBe("<one>")
  })

  test("wraps an indented line wider than the width as a command, counting the section indent", () => {
    const text = "  prog --alpha --beta"
    expect(cli_fill_paragraphs({text, width: 20, indent: "  ", fill_prose})).toBe("    prog --alpha \\\n      --beta")
  })
})

describe("cli_split_command", () => {
  test("splits at runs of spaces", () => {
    expect(cli_split_command("prog  --alpha   one")).toEqual(["prog", "--alpha", "one"])
  })

  test("keeps single and double quoted arguments whole", () => {
    expect(cli_split_command(`prog --sql 'SELECT 1' --name "a b"`)).toEqual([
      "prog",
      "--sql",
      "'SELECT 1'",
      "--name",
      '"a b"',
    ])
  })

  test("keeps a quote of the other kind inside a quoted argument", () => {
    expect(cli_split_command(`prog --parameter "'VALUE ONE'" --next`)).toEqual([
      "prog",
      "--parameter",
      `"'VALUE ONE'"`,
      "--next",
    ])
  })

  test("keeps a backslash-escaped space inside its word", () => {
    expect(cli_split_command(String.raw`prog a\ b c`)).toEqual(["prog", String.raw`a\ b`, "c"])
  })

  test("keeps a quoted command substitution whole", () => {
    expect(cli_split_command(`eval "$(prog --do-output A B)"`)).toEqual(["eval", `"$(prog --do-output A B)"`])
  })
})

describe("cli_wrap_command", () => {
  test("leaves a line that fits unchanged, including one exactly the width", () => {
    expect(cli_wrap_command({line: "  prog --alpha", width: 14})).toEqual(["  prog --alpha"])
  })

  test("breaks a wide line into continuations indented two spaces further", () => {
    expect(cli_wrap_command({line: "  prog --alpha one --beta two", width: 20})).toEqual([
      "  prog --alpha one \\",
      "    --beta two",
    ])
  })

  test("leaves room for the backslash on every line but the last", () => {
    // The line ‘prog --alpha --beta’ is exactly 19 wide, so ‘--beta’ fits only on the last line
    expect(cli_wrap_command({line: "prog --alpha --beta", width: 18})).toEqual(["prog --alpha \\", "  --beta"])
    expect(cli_wrap_command({line: "prog --alpha --beta --gamma", width: 19})).toEqual([
      "prog --alpha \\",
      "  --beta --gamma",
    ])
  })

  test("keeps every line within the width when every word fits", () => {
    const line = "  prog --one alpha --two beta --three gamma --four delta --five epsilon"
    for (const wrapped of cli_wrap_command({line, width: 24})) {
      expect(wrapped.length).toBeLessThanOrEqual(24)
    }
  })

  test("never breaks inside a quoted argument", () => {
    expect(cli_wrap_command({line: "prog --sql 'SELECT COUNT(*) FROM tickets'", width: 30})).toEqual([
      "prog --sql \\",
      "  'SELECT COUNT(*) FROM tickets'",
    ])
  })

  test("leaves a single word wider than the width whole", () => {
    expect(cli_wrap_command({line: "prog --a-very-long-option-name", width: 10})).toEqual([
      "prog \\",
      "  --a-very-long-option-name",
    ])
  })
})

describe("cli_help_width_choose", () => {
  test("prefers the COLUMNS environment variable, less argparse’s margin", () => {
    expect(cli_help_width_choose({columns_env: "100", columns_tty: 120})).toBe(98)
  })

  test("falls back to the terminal’s own width", () => {
    expect(cli_help_width_choose({columns_env: null, columns_tty: 120})).toBe(118)
  })

  test("assumes 160 columns when help is not going to a terminal", () => {
    expect(cli_help_width_choose({columns_env: null, columns_tty: undefined})).toBe(158)
  })

  test("ignores a COLUMNS value that is not a number", () => {
    expect(cli_help_width_choose({columns_env: "wide", columns_tty: undefined})).toBe(158)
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

  test("wraps an indented example line wider than the terminal, keeping a too-long word whole", () => {
    expect(make_help()).toContain("\n  demo --do-alpha \\\n    --with-a-very-long-option-that-must-never-be-wrapped\n")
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
