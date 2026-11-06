import {abort_with_error} from "./lib_abort.js"
import {DIGIT_0} from "./lib_char_digit.js"
import {EMPTY} from "./lib_char_empty.js"
import {COLON, DASH, MINUS, PLUS, SPACE} from "./lib_char_punctuation.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const UTC_SUFFIX = "+00:00"

const ZONE_NAME_LOCALE = "en-GB"

const ZONE_NAME_PATTERN = /^[A-Z]+$/

const ZONE_UTC = "UTC"

const HOUR_MILLISECONDS = 3_600_000

const MINUTE_MILLISECONDS = 60_000

// eslint-disable-next-line sonarjs/regex-complexity -- splitting the ISO 8601 form would make it harder to read
const INPUT_DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})?)?$/

const INPUT_TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/

const INPUT_ZONE_UTC = "Z"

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

type DatetimeFields = {
  year: number
  month: number
  day: number
  hours: number
  minutes: number
  seconds: number
}

// Built from local fields, then read back, so that an impossible day such as 30 February, and a
// local time skipped when the clocks go forward, both come back undefined rather than rolled over
function datetime_from_local_fields(fields: DatetimeFields): Date | undefined {
  const {year, month, day, hours, minutes, seconds} = fields

  const date = new Date(year, month - 1, day, hours, minutes, seconds)

  const valid =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hours &&
    date.getMinutes() === minutes &&
    date.getSeconds() === seconds

  return valid ? date : undefined
}

// The zone is ‘Z’ or an offset such as ‘+01:00’, which the fields are read in
function datetime_from_zoned_fields({fields, zone}: {fields: DatetimeFields; zone: string}): Date | undefined {
  const {year, month, day, hours, minutes, seconds} = fields

  const date = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds))

  const valid =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hours &&
    date.getUTCMinutes() === minutes &&
    date.getUTCSeconds() === seconds

  if (!valid) {
    return undefined
  }

  if (zone === INPUT_ZONE_UTC) {
    return date
  }

  const offset_hours = Number(zone.slice(1, 3))
  const offset_minutes = Number(zone.slice(4, 6))

  if (offset_hours > 23 || offset_minutes > 59) {
    return undefined
  }

  const sign = zone.startsWith(MINUS) ? -1 : 1
  const offset = sign * (offset_hours * 60 + offset_minutes)

  return new Date(date.valueOf() - offset * MINUTE_MILLISECONDS)
}

// A time typed by a person, such as on a command line: ‘2026-10-28’, ‘2026-10-28 09:30’ (or with
// a ‘T’ and seconds), or ‘09:30’ alone for that time today. It is read as local time, the zone
// times are shown to that person in, unless it ends with ‘Z’ or an offset such as ‘+01:00’.
// Anything else is undefined, including an impossible date and a local time that never happened.
export function datetime_parse_input(text: string): Date | undefined {
  const time_match = INPUT_TIME_PATTERN.exec(text)

  if (time_match !== null) {
    const today = datetime_now()

    return datetime_from_local_fields({
      year: today.getFullYear(),
      month: today.getMonth() + 1,
      day: today.getDate(),
      hours: Number(time_match[1]),
      minutes: Number(time_match[2]),
      seconds: Number(time_match[3] ?? 0),
    })
  }

  const match = INPUT_DATETIME_PATTERN.exec(text)

  if (match === null) {
    return undefined
  }

  const fields: DatetimeFields = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hours: Number(match[4] ?? 0),
    minutes: Number(match[5] ?? 0),
    seconds: Number(match[6] ?? 0),
  }

  const zone = match[7]

  return zone === undefined ? datetime_from_local_fields(fields) : datetime_from_zoned_fields({fields, zone})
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

// For a reader, where the zone the time was recorded in is unknown.
export function datetime_format_utc_iso_ymd_hms_zone(date: Date): string {
  return datetime_format_utc_iso_ymd_hms(date) + SPACE + ZONE_UTC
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

// The local offset from UTC at that instant, such as ‘UTC+9’ or ‘UTC-3:30’.
export function datetime_format_local_utc_offset(date: Date): string {
  const offset_minutes = -date.getTimezoneOffset()
  const sign = offset_minutes < 0 ? MINUS : PLUS
  const hours = Math.floor(Math.abs(offset_minutes) / 60)
  const minutes = Math.abs(offset_minutes) % 60
  const minutes_part = minutes === 0 ? EMPTY : COLON + String(minutes).padStart(2, DIGIT_0)

  return `${ZONE_UTC}${sign}${hours}${minutes_part}`
}

// The short name of the local time zone in force at that instant, such as ‘BST’ or ‘GMT’ in
// London. The British locale is what supplies those names, since the American one renders London
// as ‘GMT+1’. A zone with no common abbreviation, which the locale renders as ‘GMT+2’ or the like,
// is given as an offset from UTC instead.
export function datetime_format_local_zone(date: Date): string {
  const parts = new Intl.DateTimeFormat(ZONE_NAME_LOCALE, {timeZoneName: "short"}).formatToParts(date)
  const zone = parts.find((part) => part.type === "timeZoneName")?.value

  if (zone === undefined || !ZONE_NAME_PATTERN.test(zone)) {
    return datetime_format_local_utc_offset(date)
  }

  return zone
}

// For a reader, who could otherwise take a local reading for UTC.
export function datetime_format_local_iso_ymd_hms_zone(date: Date): string {
  return datetime_format_local_iso_ymd_hms(date) + SPACE + datetime_format_local_zone(date)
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
