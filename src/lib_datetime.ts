import {abort_with_error} from "./lib_abort.js"
import {EMPTY} from "./lib_char_empty.js"
import {COLON, DASH, SPACE} from "./lib_char_punctuation.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const UTC_SUFFIX = "+00:00"

const HOUR_MILLISECONDS = 3_600_000

export const DATETIME_WEEKDAYS = {
  SUNDAY: 0,
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
} as const

export function datetime_now(): Date {
  return new Date()
}

export function datetime_now_minus_days(days: number): Date {
  const date = datetime_now()
  date.setDate(date.getDate() - days)
  return date
}

export function datetime_now_plus_days(days: number): Date {
  const date = datetime_now()
  date.setDate(date.getDate() + days)
  return date
}

export function datetime_now_minus_hours(hours: number): Date {
  return new Date(datetime_now().valueOf() - hours * HOUR_MILLISECONDS)
}

export function datetime_parse(s: string): Date {
  return new Date(s)
}

export function datetime_from_iso_date_string_utc(date_string: string): Date {
  if (!ISO_DATE_PATTERN.test(date_string)) {
    abort_with_error("Date must be in format YYYY-MM-DD")
  }

  const date = new Date(`${date_string}T00:00:00Z`)

  // The shape alone accepts an impossible day: 2026-13-45 parses to an invalid date, and 2026-02-30
  // silently rolls over to 2 March. Requiring the round trip back rejects both.
  if (Number.isNaN(date.valueOf()) || !date.toISOString().startsWith(date_string)) {
    abort_with_error(`Date is not a real calendar date: ${qss(date_string)}`)
  }

  return date
}

export function datetime_parse_timestamp(timestamp: string): Date {
  const year = Number.parseInt(timestamp.slice(0, 4), 10)
  const month_index = Number.parseInt(timestamp.slice(4, 6), 10) - 1
  const day = Number.parseInt(timestamp.slice(6, 8), 10)
  const hours = Number.parseInt(timestamp.slice(8, 10), 10)
  const minutes = Number.parseInt(timestamp.slice(10, 12), 10)
  const seconds = Number.parseInt(timestamp.slice(12, 14), 10)

  const utc = Date.UTC(year, month_index, day, hours, minutes, seconds)
  const date = new Date(utc)

  return date
}

export function datetime_format_utc_iso_ymdthms(date: Date): string {
  return date.toISOString().slice(0, 19)
}

export function datetime_format_utc_iso_ymd_hms(date: Date): string {
  return date.toISOString().slice(0, 19).replace("T", SPACE)
}

export function datetime_format_utc_iso_ymd(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function datetime_format_utc_iso_ym(date: Date): string {
  return date.toISOString().slice(0, 7)
}

export function datetime_format_utc_iso_ymd_hms_offset(date: Date): string {
  return datetime_format_utc_iso_ymd_hms(date) + UTC_SUFFIX
}

// The full RFC 3339 form, keeping the fractional seconds and the ‘Z’ designator. For a timestamp
// written into a file another program parses, rather than one shown to a reader.
export function datetime_format_utc_rfc3339(date: Date): string {
  return date.toISOString()
}

export function datetime_format_utc_iso_hms(date: Date): string {
  return date.toISOString().slice(11, 19)
}

export function datetime_format_utc_timestamp_alpha(date: Date): string {
  return date.toISOString().slice(0, 19).replaceAll(DASH, EMPTY).replaceAll(COLON, EMPTY) + "Z"
}

export function datetime_format_utc_timestamp_numeric(date: Date): string {
  return date.toISOString().slice(0, 19).replaceAll(DASH, EMPTY).replaceAll(COLON, EMPTY).replace("T", EMPTY)
}

function datetime_localize(date: Date): Date {
  return new Date(date.valueOf() - date.getTimezoneOffset() * 60_000)
}

export function datetime_format_local_iso_ymdthms(date: Date): string {
  return datetime_format_utc_iso_ymdthms(datetime_localize(date))
}

export function datetime_format_local_iso_ymd_hms(date: Date): string {
  return datetime_format_utc_iso_ymd_hms(datetime_localize(date))
}

export function datetime_format_local_iso_ymd(date: Date): string {
  return datetime_format_utc_iso_ymd(datetime_localize(date))
}

export function datetime_format_local_iso_ym(date: Date): string {
  return datetime_format_utc_iso_ym(datetime_localize(date))
}

export function datetime_format_local_iso_hms(date: Date): string {
  return datetime_format_utc_iso_hms(datetime_localize(date))
}

export function datetime_format_local_timestamp_numeric(date: Date): string {
  return datetime_format_utc_timestamp_numeric(datetime_localize(date))
}

export function datetime_format_local_filename_ymd(date: Date): string {
  return datetime_format_local_iso_ymd(date).replaceAll(DASH, EMPTY)
}

export function datetime_format_local_filename_ymdthms(date: Date): string {
  return datetime_format_local_iso_ymdthms(date).replaceAll(DASH, EMPTY).replaceAll(COLON, EMPTY)
}
