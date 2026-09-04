import {LF} from "./lib_char_control.js"
import {EMPTY} from "./lib_char_empty.js"
import {string_sorter_locale} from "./lib_string_function.js"
import type {StringPredicate, StringReplacer} from "./lib_string_types.js"

export function string_array_literal(text: string): Array<string> {
  return text
    .trim()
    .split(LF)
    .map((i) => i.split("# ", 1)[0] ?? EMPTY)
    .map((i) => i.split("// ", 1)[0] ?? EMPTY)
    .map((i) => i.trim())
    .filter((i) => i !== EMPTY)
}

export function string_array_width(array: Array<string>): number {
  return array.reduce((max, item) => Math.max(max, item.length), 0)
}

export function string_array_push(array: Array<string>, item: string): void {
  array.push(item)
}

export function string_array_push_when(array: Array<string>, item: string, when: boolean | undefined): void {
  if (when !== undefined && when) {
    array.push(item)
  }
}

export function string_array_dedupe(array: Array<string>): Array<string> {
  return [...new Set(array)]
}

export function string_array_sort_locale(array: Array<string>): void {
  array.sort(string_sorter_locale)
}

export function string_array_tosorted_locale(array: Array<string>): Array<string> {
  return array.toSorted(string_sorter_locale)
}

export function string_array_filter(array: Array<string>, predicate: StringPredicate): Array<string> {
  return array.filter(predicate)
}

export function string_array_replaces(array: Array<string>, replacer: StringReplacer | null): Array<string> {
  return replacer ? array.map(replacer) : array
}

export function string_array_exclude_equals(array: Array<string>, exclude: string): Array<string> {
  return string_array_filter(array, (item: string) => item !== exclude)
}

export function string_array_exclude_startswith(array: Array<string>, pattern: string): Array<string> {
  return string_array_filter(array, (item: string) => !item.startsWith(pattern))
}

export function string_array_exclude_endswith(array: Array<string>, pattern: string): Array<string> {
  return string_array_filter(array, (item: string) => !item.endsWith(pattern))
}

export function string_array_exclude_contains(array: Array<string>, pattern: string): Array<string> {
  return string_array_filter(array, (item: string) => !item.includes(pattern))
}

export function string_array_exclude_regex(array: Array<string>, pattern: string): Array<string> {
  const regex = new RegExp(pattern)
  return string_array_filter(array, (item: string) => !regex.test(item))
}

export function string_array_difference(array1: Array<string>, array2: Array<string>): Array<string> {
  return array1.filter((item: string): boolean => !array2.includes(item))
}

export function string_array_intersection(array1: Array<string>, array2: Array<string>): Array<string> {
  return array1.filter((item: string): boolean => array2.includes(item))
}
