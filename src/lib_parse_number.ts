import {EMPTY} from "./lib_char_empty.js"

export function parse_int(input: string): number {
  return Number.parseInt(input, 10)
}

export function parse_float(input: string): number {
  return Number.parseFloat(input)
}

export function parse_int_or_undefined(input: string | undefined | null): number | undefined {
  if (input === undefined || input === null || input === EMPTY) {
    return undefined
  }

  const value = parse_int(input)

  // Unparseable input becomes undefined rather than NaN, which would defeat callers’ undefined checks
  return Number.isNaN(value) ? undefined : value
}

export function parse_float_or_undefined(input: string | undefined | null): number | undefined {
  if (input === undefined || input === null || input === EMPTY) {
    return undefined
  }

  const value = parse_float(input)

  return Number.isNaN(value) ? undefined : value
}
