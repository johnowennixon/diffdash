import {abort_with_error} from "./lib_abort.js"
import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {QUOTE_SINGLE} from "./lib_char_punctuation.js"
import {child_result_failed, child_run_output_result} from "./lib_child.js"
import {dir_sub_level_1_file_names} from "./lib_dir_sub.js"
import {HOME} from "./lib_dir_user.js"
import {env_get} from "./lib_env.js"
import {file_io_read_text, file_io_write_text} from "./lib_file_io.js"
import {file_is_file} from "./lib_file_is.js"
import {file_path_join} from "./lib_file_path.js"
import {file_sync_chmod, file_sync_remove_file} from "./lib_file_sync.js"
import {string_array_dedupe, string_array_tosorted_locale} from "./lib_string_array.js"
import type {StringObject} from "./lib_string_types.js"
import {text_split_lines} from "./lib_text.js"
import {tui_quote_smart_single} from "./lib_tui_quote.js"

// The store is one file per value: NAME.text when it is not secret, NAME.age when it
// is. The two forms are never both present for one name.
const CREDENTIALS_DIR = file_path_join(HOME, ".credentials")
const CREDENTIALS_IDENTITY = file_path_join(HOME, ".config", "age", "keys.txt")

// Public keys only, so writing a secret needs this and reading one needs the identity.
const CREDENTIALS_RECIPIENTS = file_path_join(CREDENTIALS_DIR, "age-recipients.txt")

const CREDENTIALS_SUFFIX_AGE = ".age"
const CREDENTIALS_SUFFIX_TEXT = ".text"

// A note about the value, never the value: an expiry date, which portal a token
// reaches, or that a credential is borrowed. age can carry no comment of its own,
// rejecting text before the header, after the footer, and inside the armor alike.
const CREDENTIALS_SUFFIX_COMMENT = ".comment"

// Set explicitly after every write, because the umask alone would leave a new file
// readable by group and others, and overwriting keeps whatever mode a file already had.
const CREDENTIALS_FILE_MODE = 0o600

// Anchored so a name can never contain a path separator and escape the store.
const CREDENTIALS_NAME_PATTERN = /^[A-Za-z_]\w*$/

// The profile script holds array references rather than values, so the verify sweep
// compares its exported names against the store rather than parsing values out of it.
// Two shapes count as an export: an explicit ‘export NAME=’ line, and a bare name inside
// the ‘_names=( … )’ list the profile loops over, where comments and the closing bracket
// are skipped.
export function credentials_profile_names(text: string): Array<string> {
  const names: Array<string> = []
  let in_list = false

  for (const line of text_split_lines(text)) {
    const exported = /^\s*export\s+([A-Za-z_]\w*)=/.exec(line)?.[1]

    if (exported !== undefined) {
      names.push(exported)
      continue
    }

    if (/^\s*_names=\($/.test(line)) {
      in_list = true
      continue
    }

    if (in_list) {
      if (/^\s*\)\s*$/.test(line)) {
        in_list = false
        continue
      }

      const listed = /^\s*([A-Za-z_]\w*)\s*$/.exec(line)?.[1]

      if (listed !== undefined) {
        names.push(listed)
      }
    }
  }

  return string_array_tosorted_locale(string_array_dedupe(names))
}

// Editors add a trailing newline and age preserves whatever was encrypted, so strip
// exactly one. A credential carrying a stray newline fails authentication in ways
// that look like anything except a stray newline.
function credentials_trim(text: string): string {
  return text.replace(/\r?\n$/, EMPTY)
}

function credentials_decrypt(file_path: string): string {
  if (!file_is_file(CREDENTIALS_IDENTITY)) {
    abort_with_error(`No age identity at ${tui_quote_smart_single(CREDENTIALS_IDENTITY)}`)
  }

  const result = child_run_output_result(["age", "--decrypt", "--identity", CREDENTIALS_IDENTITY, file_path], {
    errors: true,
  })

  // child_run_output_text would return an empty string here, which would hand back an
  // empty credential rather than failing, so the result is checked explicitly.
  if (child_result_failed(result)) {
    abort_with_error(`Unable to decrypt ${tui_quote_smart_single(file_path)}`)
  }

  return result.stdout
}

export function credentials_names(): Array<string> {
  const names = dir_sub_level_1_file_names(CREDENTIALS_DIR)
    .filter((name) => name.endsWith(CREDENTIALS_SUFFIX_AGE) || name.endsWith(CREDENTIALS_SUFFIX_TEXT))
    .map((name) => name.replace(/\.(age|text)$/, EMPTY))

  return string_array_tosorted_locale(string_array_dedupe(names))
}

// Comment sidecars are listed separately from values, because a comment left behind
// after its value was retired is exactly the orphan the verify sweep looks for.
export function credentials_comment_names(): Array<string> {
  const names = dir_sub_level_1_file_names(CREDENTIALS_DIR)
    .filter((name) => name.endsWith(CREDENTIALS_SUFFIX_COMMENT))
    .map((name) => name.slice(0, -CREDENTIALS_SUFFIX_COMMENT.length))

  return string_array_tosorted_locale(string_array_dedupe(names))
}

export function credentials_name_valid(name: string): boolean {
  return CREDENTIALS_NAME_PATTERN.test(name)
}

function credentials_file_path(name: string, suffix: string): string {
  if (!credentials_name_valid(name)) {
    abort_with_error(`Not a valid credential name: ${tui_quote_smart_single(name)}`)
  }

  return file_path_join(CREDENTIALS_DIR, `${name}${suffix}`)
}

// Which files a name has, reported rather than judged. The verify sweep needs to see
// the states the reader refuses, so the refusing is left to the callers that want it.
export function credentials_files(name: string): {age: boolean; comment: boolean; text: boolean} {
  return {
    age: file_is_file(credentials_file_path(name, CREDENTIALS_SUFFIX_AGE)),
    comment: file_is_file(credentials_file_path(name, CREDENTIALS_SUFFIX_COMMENT)),
    text: file_is_file(credentials_file_path(name, CREDENTIALS_SUFFIX_TEXT)),
  }
}

export function credentials_exists(name: string): boolean {
  const files = credentials_files(name)

  return files.age || files.text
}

// Which file backs a name, and whether that form means the value is secret. Both the
// reader and the callers that only need to know the form go through here, so the
// ambiguity refusal and the missing-name error are stated once.
function credentials_resolve(name: string): {path: string; secret: boolean} {
  const path_age = credentials_file_path(name, CREDENTIALS_SUFFIX_AGE)
  const path_text = credentials_file_path(name, CREDENTIALS_SUFFIX_TEXT)

  const files = credentials_files(name)

  // A .text left behind after a conversion would otherwise keep the plaintext
  // authoritative without anyone noticing, so refuse rather than pick one.
  if (files.age && files.text) {
    abort_with_error(
      `Both forms exist for ${tui_quote_smart_single(name)}: ` +
        `${tui_quote_smart_single(path_age)} and ${tui_quote_smart_single(path_text)}`,
    )
  }

  if (files.text) {
    return {path: path_text, secret: false}
  }

  if (files.age) {
    return {path: path_age, secret: true}
  }

  return abort_with_error(
    `No credential named ${tui_quote_smart_single(name)} in ${tui_quote_smart_single(CREDENTIALS_DIR)}`,
  )
}

// The store records the judgement: a value held as .text was classified not secret,
// so redacting it would protect nothing and hide something a caller may need to see.
export function credentials_is_secret(name: string): boolean {
  return credentials_resolve(name).secret
}

export function credentials_value(name: string): string {
  const {path, secret} = credentials_resolve(name)

  return credentials_trim(secret ? credentials_decrypt(path) : file_io_read_text(path))
}

// What a program consumes a credential through. The environment is consulted first,
// because a container or a wrapper has no store and supplies the value that way, and a
// value set deliberately is the one the caller meant. Otherwise the store answers. This
// is the credential counterpart of env_get, which stays for the ordinary environment
// (HOME, PATH, DISPLAY) and must not learn about the store.
export function credentials_get(name: string): string | null {
  const from_env = env_get(name)

  if (from_env !== null) {
    return from_env
  }

  return credentials_exists(name) ? credentials_value(name) : null
}

export function credentials_get_abort(name: string): string {
  return (
    credentials_get(name) ??
    abort_with_error(
      `Unable to find the credential ${tui_quote_smart_single(name)} in the environment or in ${tui_quote_smart_single(CREDENTIALS_DIR)}`,
    )
  )
}

// Reports rather than aborts, so a sweep can list every fault instead of stopping at
// the first. Null means the value could not be read at all; an empty string means it
// was read and is empty, which is a different fault and worth telling apart.
export function credentials_value_or_null(name: string): string | null {
  const files = credentials_files(name)

  if (files.age === files.text) {
    return null
  }

  if (files.text) {
    return credentials_trim(file_io_read_text(credentials_file_path(name, CREDENTIALS_SUFFIX_TEXT)))
  }

  const result = child_run_output_result(
    ["age", "--decrypt", "--identity", CREDENTIALS_IDENTITY, credentials_file_path(name, CREDENTIALS_SUFFIX_AGE)],
    {errors: false},
  )

  return child_result_failed(result) ? null : credentials_trim(result.stdout)
}

// Encrypting needs only the public recipients, so this can add a secret to a store it
// can not read. The armoured output is captured rather than written by age itself, so
// a failure leaves no partial file behind.
function credentials_encrypt(value: string): string {
  if (!file_is_file(CREDENTIALS_RECIPIENTS)) {
    abort_with_error(`No age recipients at ${tui_quote_smart_single(CREDENTIALS_RECIPIENTS)}`)
  }

  const result = child_run_output_result(["age", "--armor", "--recipients-file", CREDENTIALS_RECIPIENTS], {
    errors: true,
    input: value,
  })

  if (child_result_failed(result)) {
    abort_with_error(`Unable to encrypt a value for ${tui_quote_smart_single(CREDENTIALS_RECIPIENTS)}`)
  }

  return result.stdout
}

export function credentials_file_write({file_path, text}: {file_path: string; text: string}): void {
  file_io_write_text({file_path, text})
  file_sync_chmod({file_path, mode: CREDENTIALS_FILE_MODE})
}

// Writes one value in the requested form and returns the path written. The opposite
// form is refused rather than overwritten, so the one-file-per-name invariant holds
// structurally instead of depending on every caller remembering it.
export function credentials_write({name, secret, value}: {name: string; secret: boolean; value: string}): string {
  const path_other = credentials_file_path(name, secret ? CREDENTIALS_SUFFIX_TEXT : CREDENTIALS_SUFFIX_AGE)

  if (file_is_file(path_other)) {
    abort_with_error(
      `The other form already exists for ${tui_quote_smart_single(name)}: ${tui_quote_smart_single(path_other)}`,
    )
  }

  const path = credentials_file_path(name, secret ? CREDENTIALS_SUFFIX_AGE : CREDENTIALS_SUFFIX_TEXT)

  credentials_file_write({file_path: path, text: secret ? credentials_encrypt(value) : `${value}${LF}`})

  return path
}

// A comment is optional, so a missing file is not an error, unlike a missing value.
export function credentials_comment(name: string): string | null {
  if (!CREDENTIALS_NAME_PATTERN.test(name)) {
    abort_with_error(`Not a valid credential name: ${tui_quote_smart_single(name)}`)
  }

  const path = file_path_join(CREDENTIALS_DIR, `${name}${CREDENTIALS_SUFFIX_COMMENT}`)

  return file_is_file(path) ? credentials_trim(file_io_read_text(path)) : null
}

// Writes the sidecar and returns the path written. Nothing here reads the value, so a
// comment can be added to a credential encrypted to a recipient we do not hold.
export function credentials_comment_write({name, comment}: {name: string; comment: string}): string {
  const path = credentials_file_path(name, CREDENTIALS_SUFFIX_COMMENT)

  credentials_file_write({file_path: path, text: `${comment}${LF}`})

  return path
}

// An absent sidecar is how a credential with no comment is held, so removing one that
// was never there is the ordinary case rather than a fault. The return says which it
// was, because only an actual removal is worth reporting.
export function credentials_comment_remove(name: string): boolean {
  const path = credentials_file_path(name, CREDENTIALS_SUFFIX_COMMENT)

  if (!file_is_file(path)) {
    return false
  }

  file_sync_remove_file(path)

  return true
}

// A single-line prompt can neither show nor accept a comment holding a newline, so one
// of those is left alone rather than silently flattened onto one line.
export function credentials_comment_editable(comment: string | null): boolean {
  return comment === null || !comment.includes(LF)
}

// Reads the store rather than the profile script: that script now holds array
// references instead of values, so parsing it would yield the reference text.
export function credentials_read(): StringObject {
  const credentials: StringObject = {}

  for (const name of credentials_names()) {
    credentials[name] = credentials_value(name)
  }

  return credentials
}

// Single quotes make the shell take the value literally, so the only character
// needing care is the single quote itself, which is closed, escaped and reopened.
function credentials_bash_quote(value: string): string {
  return `'${value.replaceAll(QUOTE_SINGLE, String.raw`'\''`)}'`
}

// One invocation for the whole store: a per-value command substitution in a profile
// script costs a process each, which measured over eleven seconds for every shell.
// Given names, only those are read, so a profile that exports a handful does not
// decrypt every secret in the store to do it; a name that is not held aborts, because
// an export line behind it would otherwise export an empty string silently.
export function credentials_bash_array(array_name: string, names?: Array<string>): string {
  if (!CREDENTIALS_NAME_PATTERN.test(array_name)) {
    abort_with_error(`Not a valid array name: ${tui_quote_smart_single(array_name)}`)
  }

  const entries =
    names === undefined
      ? Object.entries(credentials_read())
      : string_array_dedupe(names).map((name) => [name, credentials_value(name)] as const)

  const lines = entries.map(([name, value]) => `${array_name}[${name}]=${credentials_bash_quote(value)}`)

  return [`declare -gA ${array_name}`, ...lines].join(LF)
}
