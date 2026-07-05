import {describe, expect, test} from "#test-harness"

import {
  datetime_format_utc_iso_hms,
  datetime_format_utc_iso_ymd,
  datetime_format_utc_iso_ymd_hms,
  datetime_format_utc_iso_ymdthms,
  datetime_format_utc_timestamp_alpha,
  datetime_format_utc_timestamp_numeric,
  datetime_parse,
  datetime_parse_timestamp,
} from "../src/lib_datetime.js"

const sample = new Date("2024-03-09T14:25:36.000Z")

describe("datetime_parse", () => {
  test("parses an ISO string into a Date", () => {
    expect(datetime_parse("2024-03-09T14:25:36.000Z").getTime()).toBe(sample.getTime())
  })
})

describe("datetime_parse_timestamp", () => {
  test("parses a 14-digit UTC timestamp", () => {
    const date = datetime_parse_timestamp("20240309142536")
    expect(date.getTime()).toBe(sample.getTime())
  })
})

describe("datetime_format_utc_iso_ymdthms", () => {
  test("formats with a T separator and no fractional seconds", () => {
    expect(datetime_format_utc_iso_ymdthms(sample)).toBe("2024-03-09T14:25:36")
  })
})

describe("datetime_format_utc_iso_ymd_hms", () => {
  test("formats with a space separator", () => {
    expect(datetime_format_utc_iso_ymd_hms(sample)).toBe("2024-03-09 14:25:36")
  })
})

describe("datetime_format_utc_iso_ymd", () => {
  test("formats just the date", () => {
    expect(datetime_format_utc_iso_ymd(sample)).toBe("2024-03-09")
  })
})

describe("datetime_format_utc_iso_hms", () => {
  test("formats just the time", () => {
    expect(datetime_format_utc_iso_hms(sample)).toBe("14:25:36")
  })
})

describe("datetime_format_utc_timestamp_alpha", () => {
  test("removes dashes and colons and appends Z", () => {
    expect(datetime_format_utc_timestamp_alpha(sample)).toBe("20240309T142536Z")
  })
})

describe("datetime_format_utc_timestamp_numeric", () => {
  test("removes dashes, colons and the T separator", () => {
    expect(datetime_format_utc_timestamp_numeric(sample)).toBe("20240309142536")
  })
})
