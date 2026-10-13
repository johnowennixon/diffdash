import {describe, expect, test} from "#test-harness"

import {
  datetime_format_local_filename_ymd,
  datetime_format_local_filename_ymdthms,
  datetime_format_local_iso_ymd_hms,
  datetime_format_local_timestamp_numeric,
  datetime_format_utc_iso_hms,
  datetime_format_utc_iso_ym,
  datetime_format_utc_iso_ymd,
  datetime_format_utc_iso_ymd_hms,
  datetime_format_utc_iso_ymdthms,
  datetime_format_utc_timestamp_alpha,
  datetime_format_utc_timestamp_numeric,
  datetime_from_iso_date_string_utc,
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

describe("datetime_format_utc_iso_ym", () => {
  test("gives the year and month only", () => {
    expect(datetime_format_utc_iso_ym(sample)).toBe("2024-03")
  })
})

describe("datetime_format_local_filename_ymd", () => {
  test("gives eight digits, safe to use in a filename", () => {
    expect(datetime_format_local_filename_ymd(sample)).toMatch(/^\d{8}$/)
  })
})

describe("datetime_format_local_filename_ymdthms", () => {
  test("gives digits around a T separator, with no colons to escape", () => {
    expect(datetime_format_local_filename_ymdthms(sample)).toMatch(/^\d{8}T\d{6}$/)
  })
})

function pad(value: number): string {
  return String(value).padStart(2, "0")
}

describe("datetime_format_local_iso_ymd_hms", () => {
  // A summer instant, so that under British Summer Time the local reading differs from UTC
  test("gives the local wall-clock reading", () => {
    const summer = new Date("2024-07-09T14:25:36.000Z")
    const date = `${summer.getFullYear()}-${pad(summer.getMonth() + 1)}-${pad(summer.getDate())}`
    const time = `${pad(summer.getHours())}:${pad(summer.getMinutes())}:${pad(summer.getSeconds())}`
    expect(datetime_format_local_iso_ymd_hms(summer)).toBe(`${date} ${time}`)
  })
})

describe("datetime_format_local_timestamp_numeric", () => {
  test("gives fourteen digits with no separators", () => {
    expect(datetime_format_local_timestamp_numeric(sample)).toMatch(/^\d{14}$/)
  })
})

describe("datetime_from_iso_date_string_utc", () => {
  test("reads a date as midnight UTC", () => {
    expect(datetime_from_iso_date_string_utc("2020-10-05").toISOString()).toBe("2020-10-05T00:00:00.000Z")
  })

  test("reads a leap day", () => {
    expect(datetime_from_iso_date_string_utc("2024-02-29").toISOString()).toBe("2024-02-29T00:00:00.000Z")
  })
})
