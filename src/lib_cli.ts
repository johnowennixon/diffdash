import type {
  ArgumentGroup,
  ArgumentOptions,
  ArgumentParserOptions,
  HelpFormatterOptions,
  MutuallyExclusiveGroup,
  Namespace,
} from "argparse"
import {Action, ArgumentError, ArgumentParser, HelpFormatter} from "argparse"

import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {
  ASTERISK,
  BACKSLASH,
  COMMA,
  DASH,
  PLUS,
  QUESTION,
  QUOTE_DOUBLE,
  QUOTE_SINGLE,
  SPACE,
  UNDERSCORE,
} from "./lib_char_punctuation.js"
import {debug_channels, debug_inspect_when} from "./lib_debug.js"
import {env_get} from "./lib_env.js"
import {file_path_basename} from "./lib_file_path.js"
import {stdio_tty_get_columns_stdout} from "./lib_stdio_tty.js"
import {SPACES_2} from "./lib_tui_columns.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"
import type {TypeInferExpand} from "./lib_type_infer.js"

type CliKind = "string" | "integer" | "boolean" | "choice" | "list_space" | "list_append" | "meg" | "group"

type CliOptions = ArgumentOptions & {positional?: boolean}

type CliGeneric<V> = {
  kind: CliKind
  options: CliOptions
  value: V
}

type CliSchema = {[key: string]: CliGeneric<unknown>}

type CliStringOptional = CliGeneric<string | undefined>
type CliStringAlways = CliGeneric<string>
type CliIntegerOptional = CliGeneric<number | undefined>
type CliIntegerAlways = CliGeneric<number>
type CliBooleanAlways = CliGeneric<boolean>
export type CliChoiceOptional<C> = CliGeneric<C | undefined>
type CliChoiceAlways<C> = CliGeneric<C>
type CliList = CliGeneric<Array<string>>
type CliMeg<V extends CliSchema> = {
  kind: "meg"
  options: CliOptions
  value: V
  title?: string
  description?: string
}

// A group gathers its options under a heading of their own in the help, and unlike a mutually exclusive
// group lets any number of them be given together. A required group needs at least one of them.
type CliGroup<V extends CliSchema> = {
  kind: "group"
  options: CliOptions
  value: V
  title?: string
  description: string
}

type CliNested<V extends CliSchema> = CliMeg<V> | CliGroup<V>

type CliParamsMeg = {
  title?: string
  description: string
}

type CliParamsGroup = {
  title?: string
  description: string
}

type CliParamsHelp = {
  help: string
}

type CliParamsMetavar = {
  help: string
  metavar?: string
}

type CliParamsDefault<V> = {
  help: string
  metavar?: string
  default: V
}

type CliParamsChoices = {
  help: string
  metavar?: string
  choices: Array<string>
}

type CliParamsChoicesDefault<V> = {
  help: string
  metavar?: string
  choices: Array<string>
  default: V
}

export function cli_string_optional(params: CliParamsMetavar): CliStringOptional {
  const {help, metavar} = params
  const options: CliOptions = {help, metavar}
  return {kind: "string", options, value: EMPTY}
}

export function cli_string_required(params: CliParamsMetavar): CliStringAlways {
  const {help, metavar} = params
  const options: CliOptions = {help, metavar, required: true}
  return {kind: "string", options, value: EMPTY}
}

export function cli_string_default(params: CliParamsDefault<string>): CliStringAlways {
  const {help, metavar, default: _default} = params
  const options: CliOptions = {help, metavar, default: _default}
  return {kind: "string", options, value: EMPTY}
}

export function cli_string_positional_required(params: CliParamsMetavar): CliStringAlways {
  const {help, metavar} = params
  const options: CliOptions = {help, metavar, positional: true}
  return {kind: "string", options, value: EMPTY}
}

export function cli_string_positional_optional(params: CliParamsMetavar): CliStringOptional {
  const {help, metavar} = params
  const options: CliOptions = {help, metavar, positional: true, nargs: QUESTION}
  return {kind: "string", options, value: EMPTY}
}

export function cli_integer_optional(params: CliParamsMetavar): CliIntegerOptional {
  const {help, metavar} = params
  const options: CliOptions = {help, metavar}
  return {kind: "integer", options, value: 0}
}

export function cli_integer_default(params: CliParamsDefault<number>): CliIntegerAlways {
  const {help, metavar, default: _default} = params
  const options: CliOptions = {help, metavar, default: _default}
  return {kind: "integer", options, value: 0}
}

export function cli_boolean_always(params: CliParamsHelp): CliBooleanAlways {
  const {help} = params
  const options: CliOptions = {help}
  return {kind: "boolean", options, value: false}
}

// A boolean flag can only ever set the value to true, like argparse’s ‘store_true’, so a default of
// true makes the flag inert - prefer cli_boolean_always and a false default
export function cli_boolean_default(params: CliParamsDefault<boolean>): CliBooleanAlways {
  const {help, default: _default} = params
  const options: CliOptions = {help, default: _default}
  return {kind: "boolean", options, value: false}
}

export function cli_choice_optional<C>(params: CliParamsChoices): CliChoiceOptional<C> {
  const {help, metavar, choices} = params
  const options: CliOptions = {help, metavar, choices}
  return {kind: "choice", options, value: undefined}
}

export function cli_choice_required<C>(params: CliParamsChoices): CliChoiceAlways<C> {
  const {help, metavar, choices} = params
  const options: CliOptions = {help, metavar, choices, required: true}
  return {kind: "choice", options, value: undefined as C}
}

export function cli_choice_default<C>(params: CliParamsChoicesDefault<C>): CliChoiceAlways<C> {
  const {help, metavar, choices, default: _default} = params
  const options: CliOptions = {help, metavar, choices, default: _default}
  return {kind: "choice", options, value: undefined as C}
}

export function cli_list_positional(params: CliParamsHelp): CliList {
  const {help} = params
  const options: CliOptions = {help, positional: true}
  return {kind: "list_space", options, value: []}
}

export function cli_list_positional_optional(params: CliParamsHelp): CliList {
  const {help} = params
  const options: CliOptions = {help, positional: true, nargs: ASTERISK, default: []}
  return {kind: "list_space", options, value: []}
}

export function cli_list_space_optional(params: CliParamsMetavar): CliList {
  const {help, metavar} = params
  const options: CliOptions = {help, metavar, default: []}
  return {kind: "list_space", options, value: []}
}

export function cli_list_append_optional(params: CliParamsMetavar): CliList {
  const {help, metavar} = params
  const options: CliOptions = {help, metavar, default: []}
  return {kind: "list_append", options, value: []}
}

export function cli_meg_optional<T extends CliSchema>(meg_schema: T, params?: CliParamsMeg): CliMeg<T> {
  return {kind: "meg", options: {required: false}, value: meg_schema, ...params}
}

export function cli_meg_required<T extends CliSchema>(meg_schema: T, params?: CliParamsMeg): CliMeg<T> {
  return {kind: "meg", options: {required: true}, value: meg_schema, ...params}
}

export function cli_group_optional<T extends CliSchema>(group_schema: T, params: CliParamsGroup): CliGroup<T> {
  return {kind: "group", options: {required: false}, value: group_schema, ...params}
}

export function cli_group_required<T extends CliSchema>(group_schema: T, params: CliParamsGroup): CliGroup<T> {
  return {kind: "group", options: {required: true}, value: group_schema, ...params}
}

type CliParsedArgsOld<T extends CliSchema> = {
  [K in keyof T]: T[K] extends CliBooleanAlways
    ? boolean
    : T[K] extends CliIntegerAlways
      ? number
      : T[K] extends CliIntegerOptional
        ? number | undefined
        : T[K] extends CliList
          ? Array<string>
          : T[K] extends CliNested<infer U>
            ? {
                [NestedK in keyof U]: U[NestedK] extends CliBooleanAlways
                  ? boolean
                  : U[NestedK] extends CliIntegerAlways
                    ? number
                    : U[NestedK] extends CliIntegerOptional
                      ? number | undefined
                      : U[NestedK] extends CliList
                        ? Array<string>
                        : U[NestedK] extends CliChoiceAlways<infer C>
                          ? C
                          : U[NestedK] extends CliChoiceOptional<infer C>
                            ? C | undefined
                            : U[NestedK] extends CliStringAlways
                              ? string
                              : U[NestedK] extends CliStringOptional
                                ? string | undefined
                                : never
              }
            : T[K] extends CliChoiceAlways<infer C>
              ? C
              : T[K] extends CliChoiceOptional<infer C>
                ? C | undefined
                : T[K] extends CliStringAlways
                  ? string
                  : T[K] extends CliStringOptional
                    ? string | undefined
                    : never
}

export type CliParsedArgs<T extends CliSchema> = TypeInferExpand<CliParsedArgsOld<T>>

function cli_omit<T, K extends keyof T>(obj: T, key_to_omit: K): Omit<T, K> {
  const {[key_to_omit]: _, ...rest} = obj
  return rest
}

// The options given so far in each parse. Every parse fills a namespace of its own, so keying on it keeps
// one parse from seeing the options of another.
const cli_given_dests = new WeakMap<Namespace, Set<string>>()

// argparse’s own ‘store’ and ‘store_true’ actions keep the last of several occurrences, so a repeated option
// would silently replace the earlier ones. This action refuses the repeat instead. A flag that takes no
// value is registered with ‘nargs’ 0 and stores its ‘const’.
class CliActionOnce extends Action {
  override call(_parser: ArgumentParser, namespace: Namespace, values: unknown): void {
    let given = cli_given_dests.get(namespace)
    if (given === undefined) {
      given = new Set()
      cli_given_dests.set(namespace, given)
    }

    if (given.has(this.dest)) {
      throw new ArgumentError(this, "may be given only once")
    }

    given.add(this.dest)

    namespace[this.dest] = this.nargs === 0 ? this.const : values
  }
}

function cli_add_argument({
  key,
  cli,
  container,
}: {
  key: string
  cli: CliGeneric<unknown>
  container: ArgumentGroup | MutuallyExclusiveGroup
}): void {
  const is_positional = cli.options.positional === true

  const key_amended = is_positional ? key : `--${key.replaceAll(UNDERSCORE, DASH)}`

  const options = cli_omit(cli.options, "positional")

  // A positional argument is filled once by its position, so only an option can be repeated
  const options_single: CliOptions = is_positional ? {} : {action: CliActionOnce}

  switch (cli.kind) {
    case "string":
    case "choice":
      container.add_argument(key_amended, {...options, ...options_single})
      break
    case "integer":
      container.add_argument(key_amended, {...options, type: "int", ...options_single})
      break
    case "boolean":
      // The same as argparse’s ‘store_true’, which defaults to false
      container.add_argument(key_amended, {default: false, ...options, nargs: 0, const: true, action: CliActionOnce})
      break
    case "list_space":
      // An nargs already present in the options (e.g. ‘*’ for an optional positional list) wins
      if (cli.options.positional === true) {
        container.add_argument(key_amended, {nargs: PLUS, ...options})
      } else {
        // The default ‘store’ action would let a repeated option silently replace the earlier occurrences
        container.add_argument(key_amended, {nargs: PLUS, ...options, action: "extend"})
      }
      break
    case "list_append":
      container.add_argument(key_amended, {...options, action: "append"})
      break
    case "meg":
      // argparse forbids nesting a mutually exclusive group inside another
      throw new Error("Cannot nest a mutually exclusive group inside another")
    case "group":
      throw new Error("Cannot nest a group inside another")
    default:
      throw new Error("Unknown argument kind")
  }
}

function cli_add_meg({key, cli, parser}: {key: string; cli: CliMeg<CliSchema>; parser: ArgumentParser}): void {
  // Each group gets a help section of its own, headed by its title or else by its schema key.
  // The usage line is built from the arguments alone, so the section has no effect on it.
  const argument_group = parser.add_argument_group({
    title: cli.title ?? key.replaceAll(UNDERSCORE, SPACE),
    description: cli.description,
  })

  const mutually_exclusive_group = argument_group.add_mutually_exclusive_group({
    required: cli.options.required === true,
  })

  const meg_schema = cli.value

  for (const meg_key in meg_schema) {
    if (!Object.hasOwn(meg_schema, meg_key)) {
      continue
    }

    const meg_cli = meg_schema[meg_key]
    if (!meg_cli) {
      continue
    }

    cli_add_argument({key: meg_key, cli: meg_cli, container: mutually_exclusive_group})
  }
}

// A member of a required group, by the destination its value is stored in and the option that sets it
type CliGroupMember = {dest: string; option: string}

// An option taking one value or none records itself as given, and a list holds something only once given
function cli_group_member_given({namespace, dest}: {namespace: Namespace; dest: string}): boolean {
  const value: unknown = namespace[dest]

  return cli_given_dests.get(namespace)?.has(dest) === true || (Array.isArray(value) && value.length > 0)
}

// argparse checks that a required mutually exclusive group had one of its options given, but has no such check
// for an argument group, so this parser adds one after argparse’s own, reporting a failure in the same way
class CliArgumentParser extends ArgumentParser {
  readonly cli_groups_required: Array<Array<CliGroupMember>> = []

  override parse_known_args<T extends object = Namespace>(args?: Array<string>, namespace?: T): [T, Array<string>] {
    const [parsed, extras] = super.parse_known_args(args, namespace)

    for (const members of this.cli_groups_required) {
      if (!members.some(({dest}) => cli_group_member_given({namespace: parsed, dest}))) {
        const message = `at least one of the arguments ${members.map(({option}) => option).join(SPACE)} is required`

        if (this.exit_on_error) {
          this.error(message)
        }

        throw new ArgumentError(undefined, message)
      }
    }

    return [parsed, extras]
  }
}

function cli_add_group({key, cli, parser}: {key: string; cli: CliGroup<CliSchema>; parser: CliArgumentParser}): void {
  const argument_group = parser.add_argument_group({
    title: cli.title ?? key.replaceAll(UNDERSCORE, SPACE),
    description: cli.description,
  })

  const members: Array<CliGroupMember> = []

  for (const [group_key, group_cli] of Object.entries(cli.value)) {
    // A positional argument is always given a value, so it could never be told apart as given
    if (cli.options.required === true && group_cli.options.positional === true) {
      throw new Error(`Cannot put the positional argument ${qss(group_key)} in a required group`)
    }

    cli_add_argument({key: group_key, cli: group_cli, container: argument_group})

    members.push({dest: group_key, option: `--${group_key.replaceAll(UNDERSCORE, DASH)}`})
  }

  if (cli.options.required === true) {
    parser.cli_groups_required.push(members)
  }
}

function cli_flatten_entries(cli_schema: CliSchema): Array<[string, CliGeneric<unknown>]> {
  const entries: Array<[string, CliGeneric<unknown>]> = []

  for (const [key, cli] of Object.entries(cli_schema)) {
    if (cli.kind === "meg" || cli.kind === "group") {
      entries.push(...cli_flatten_entries((cli as CliNested<CliSchema>).value))
    } else {
      entries.push([key, cli])
    }
  }

  return entries
}

// A space-separated list takes every following argument up to the next option, so the positional arguments
// would end up inside it unless they came first or followed a ‘--’
function cli_check_list_space_positional(cli_schema: CliSchema): void {
  const entries = cli_flatten_entries(cli_schema)

  const positionals = entries.filter(([, cli]) => cli.options.positional === true).map(([key]) => qss(key))

  if (positionals.length === 0) {
    return
  }

  for (const [key, cli] of entries) {
    if (cli.kind === "list_space" && cli.options.positional !== true) {
      const option = `--${key.replaceAll(UNDERSCORE, DASH)}`
      throw new Error(
        `The space-separated list option ${qss(option)} would consume the positional arguments ${positionals.join(COMMA + SPACE)} - use cli_list_append_optional`,
      )
    }
  }
}

function cli_add_keys({cli_schema, parser}: {cli_schema: CliSchema; parser: CliArgumentParser}): void {
  for (const key in cli_schema) {
    if (!Object.hasOwn(cli_schema, key)) {
      continue
    }

    const cli = cli_schema[key]
    if (!cli) {
      continue
    }

    if (cli.kind === "meg") {
      cli_add_meg({key, cli: cli as CliMeg<CliSchema>, parser})
    } else if (cli.kind === "group") {
      cli_add_group({key, cli: cli as CliGroup<CliSchema>, parser})
    } else {
      cli_add_argument({key, cli, container: parser})
    }
  }
}

function cli_recursive_parse<U extends CliSchema>({
  schema,
  namespace,
}: {
  schema: U
  namespace: Namespace
}): CliParsedArgs<U> {
  const result: Partial<CliParsedArgs<U>> = {}

  for (const key in schema) {
    if (!Object.hasOwn(schema, key)) {
      continue
    }

    const cli = schema[key]
    if (!cli) {
      continue
    }

    if (cli.kind === "meg" || cli.kind === "group") {
      const nested_schema = cli.value as CliSchema
      result[key] = cli_recursive_parse({
        schema: nested_schema,
        namespace,
      }) as CliParsedArgs<U>[Extract<keyof U, string>]
    } else {
      result[key] = namespace[key] as CliParsedArgs<U>[Extract<keyof U, string>]
    }
  }

  return result as CliParsedArgs<U>
}

type CliFillText = (text: string, width: number, indent: string) => string

// argparse publishes no hook for reflowing paragraphs, so this borrows its own filler, the method that
// its RawDescriptionHelpFormatter overrides in the same way, to keep the width and indent it chooses
// eslint-disable-next-line no-underscore-dangle -- the name is argparse’s
const cli_fill_text_base = (HelpFormatter.prototype as unknown as {_fill_text: CliFillText})._fill_text

// The width assumed when help is not going to a terminal, such as when it is piped
const CLI_HELP_COLUMNS_FALLBACK = 160

// argparse leaves this many columns unused at the right-hand edge
const CLI_HELP_COLUMNS_MARGIN = 2

// A continuation line is indented this much further than the line it continues
const CLI_COMMAND_CONTINUATION_INDENT = SPACES_2

const CLI_COMMAND_CONTINUATION = SPACE + BACKSLASH

export function cli_help_width_choose({
  columns_env,
  columns_tty,
}: {
  columns_env: string | null
  columns_tty: number | undefined
}): number {
  // The same order as argparse’s own, which ends in 80 rather than in our fallback. A zero or an unreadable
  // ‘COLUMNS’ falls through to the next choice, as it does there.
  // eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- the falling through is the point
  const columns = Number(columns_env) || columns_tty || CLI_HELP_COLUMNS_FALLBACK
  return columns - CLI_HELP_COLUMNS_MARGIN
}

function cli_help_width(): number {
  return cli_help_width_choose({columns_env: env_get("COLUMNS"), columns_tty: stdio_tty_get_columns_stdout()})
}

export function cli_split_command(command: string): Array<string> {
  // Splits at runs of spaces outside quotes, so a quoted argument such as ‘'SELECT 1'’ stays one word
  const words: Array<string> = []
  let word = EMPTY
  let quote: string | undefined
  let escaped = false

  for (const char of command) {
    if (escaped) {
      word += char
      escaped = false
    } else if (quote !== undefined) {
      word += char
      if (char === quote) {
        quote = undefined
      }
      // eslint-disable-next-line unicorn/prefer-switch -- the first two tests are on the state, not on the character
    } else if (char === BACKSLASH) {
      word += char
      escaped = true
    } else if (char === QUOTE_SINGLE || char === QUOTE_DOUBLE) {
      word += char
      quote = char
    } else if (char === SPACE) {
      if (word !== EMPTY) {
        words.push(word)
        word = EMPTY
      }
    } else {
      word += char
    }
  }

  if (word !== EMPTY) {
    words.push(word)
  }

  return words
}

export function cli_wrap_command({line, width}: {line: string; width: number}): Array<string> {
  // A command wider than the width is broken between words into shell continuations, each ending in a
  // backslash, so that it still copies and runs as one command. A single word too wide stays whole.
  if (line.length <= width) {
    return [line]
  }

  const command = line.trimStart()
  const leading = line.slice(0, line.length - command.length)
  const words = cli_split_command(command)
  const lines: Array<string> = []
  let current = leading + (words[0] ?? EMPTY)

  for (const [index, word] of words.entries()) {
    if (index === 0) {
      continue
    }

    // Every line but the last must leave room for the continuation
    const reserve = index === words.length - 1 ? 0 : CLI_COMMAND_CONTINUATION.length

    if (current.length + SPACE.length + word.length + reserve <= width) {
      current += SPACE + word
    } else {
      lines.push(current + CLI_COMMAND_CONTINUATION)
      current = leading + CLI_COMMAND_CONTINUATION_INDENT + word
    }
  }

  lines.push(current)

  return lines
}

export function cli_fill_paragraphs({
  text,
  width,
  indent,
  fill_prose,
}: {
  text: string
  width: number
  indent: string
  fill_prose: (prose: string) => string
}): string {
  // Blank lines separate paragraphs, and a line starting with whitespace (such as an example) is kept as
  // written unless it is wider than the width, when it is wrapped as a command. Every other run of lines is
  // joined and wrapped as prose.
  const parts: Array<string> = []
  let prose: Array<string> = []

  function cli_fill_paragraphs_flush(): void {
    if (prose.length > 0) {
      parts.push(fill_prose(prose.join(SPACE)))
      prose = []
    }
  }

  for (const line of text.split(LF)) {
    if (line.trim() === EMPTY) {
      cli_fill_paragraphs_flush()
      if (parts.length > 0 && parts.at(-1) !== EMPTY) {
        parts.push(EMPTY)
      }
    } else if (/^\s/.test(line)) {
      cli_fill_paragraphs_flush()
      parts.push(...cli_wrap_command({line: indent + line.trimEnd(), width}))
    } else {
      prose.push(line.trim())
    }
  }

  cli_fill_paragraphs_flush()

  if (parts.at(-1) === EMPTY) {
    parts.pop()
  }

  return parts.join(LF)
}

class CliHelpFormatter extends HelpFormatter {
  constructor(options: HelpFormatterOptions) {
    super({...options, width: options.width ?? cli_help_width()})
  }

  // eslint-disable-next-line unicorn/prefer-private-class-fields -- this overrides argparse’s own method
  _fill_text(text: string, width: number, indent: string): string {
    const fill_prose = (prose: string): string => cli_fill_text_base.call(this, prose, width, indent)
    return cli_fill_paragraphs({text, width, indent, fill_prose})
  }
}

const PROGRAM_EXTENSIONS: ReadonlyArray<string> = [".js", ".ts"]

// A command has no extension, while its program runs as src/<name>.ts through its shim and as dist/src/<name>.js
// from the tests, so the extension is dropped to make the help and errors name the command as typed.
export function cli_program_name(path_script: string): string {
  const name = file_path_basename(path_script)
  const extension = PROGRAM_EXTENSIONS.find((candidate) => name.endsWith(candidate))

  return extension === undefined ? name : name.slice(0, -extension.length)
}

export function cli_make_argument_parser({
  cli_schema,
  description,
  epilogue,
}: {
  cli_schema: CliSchema
  description: string
  epilogue?: string
}): ArgumentParser {
  const path_script = process.argv[1]

  const argument_parser_options = {
    prog: path_script === undefined ? undefined : cli_program_name(path_script),
    description,
    epilog: epilogue,
    formatter_class: CliHelpFormatter,
    allow_abbrev: false,
  } as unknown as ArgumentParserOptions

  cli_check_list_space_positional(cli_schema)

  const parser = new CliArgumentParser(argument_parser_options)

  cli_add_keys({cli_schema, parser})

  return parser
}

export function cli_make_parser<T extends CliSchema>({
  cli_schema,
  description,
  epilogue,
}: {
  cli_schema: T
  description: string
  epilogue?: string
}): {
  parsed_args: CliParsedArgs<T>
} {
  const parser = cli_make_argument_parser({cli_schema, description, epilogue})

  const namespace = parser.parse_args()

  debug_inspect_when(debug_channels.cli, namespace, "namespace")

  const parsed_args = cli_recursive_parse({schema: cli_schema, namespace})

  return {parsed_args}
}
