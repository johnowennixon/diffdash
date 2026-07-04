import {DASH, QUOTE_DOUBLE, QUOTE_SINGLE} from "./lib_char_punctuation.js"

export const LEFT_DOUBLE_QUOTATION_MARK = "“"
export const LEFT_SINGLE_QUOTATION_MARK = "‘"
export const RIGHT_DOUBLE_QUOTATION_MARK = "”"
export const RIGHT_SINGLE_QUOTATION_MARK = "’"

export const EM_DASH = "\u{2014}"
export const EN_DASH = "\u{2013}"
export const NON_BREAKING_HYPHEN = "\u{2011}"

export function char_smart_dash_to_hyphen(text: string): string {
  return text.replaceAll(EN_DASH, DASH).replaceAll(EM_DASH, DASH).replaceAll(NON_BREAKING_HYPHEN, DASH)
}

export function char_smart_remove(text: string): string {
  return text
    .replaceAll(LEFT_DOUBLE_QUOTATION_MARK, QUOTE_DOUBLE)
    .replaceAll(LEFT_SINGLE_QUOTATION_MARK, QUOTE_SINGLE)
    .replaceAll(RIGHT_DOUBLE_QUOTATION_MARK, QUOTE_DOUBLE)
    .replaceAll(RIGHT_SINGLE_QUOTATION_MARK, QUOTE_SINGLE)
}
