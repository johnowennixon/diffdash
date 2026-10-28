import {afterEach, describe, expect, test} from "#test-harness"

import {
  datetime_format_local_filename_ymd,
  datetime_format_local_filename_ymdthms,
  datetime_format_local_iso_ymd_hms,
  datetime_format_local_iso_ymd_hms_zone,
  datetime_format_local_timestamp_numeric,
  datetime_format_local_utc_offset,
  datetime_format_local_zone,
  datetime_format_utc_iso_hms,
  datetime_format_utc_iso_ym,
  datetime_format_utc_iso_ymd,
  datetime_format_utc_iso_ymd_hms,
  datetime_format_utc_iso_ymd_hms_zone,
  datetime_format_utc_iso_ymdthms,
  datetime_format_utc_timestamp_alpha,
  datetime_format_utc_timestamp_numeric,
  datetime_from_iso_date_string_utc,
  datetime_parse,
  datetime_parse_input,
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

describe("datetime_format_utc_iso_ymd_hms_zone", () => {
  test("names UTC after the reading", () => {
    expect(datetime_format_utc_iso_ymd_hms_zone(sample)).toBe("2024-03-09 14:25:36 UTC")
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

const SAVED_TZ = process.env["TZ"]

// Assigning undefined would store the string ‘undefined’, so an unset zone is deleted instead.
function restore_tz(): void {
  if (SAVED_TZ === undefined) {
    delete process.env["TZ"]
  } else {
    process.env["TZ"] = SAVED_TZ
  }
}

describe("datetime_format_local_zone", () => {
  afterEach(restore_tz)

  test("names British Summer Time in summer", () => {
    process.env["TZ"] = "Europe/London"
    expect(datetime_format_local_zone(new Date("2026-07-01T12:00:00Z"))).toBe("BST")
  })

  test("names Greenwich Mean Time in winter", () => {
    process.env["TZ"] = "Europe/London"
    expect(datetime_format_local_zone(new Date("2026-01-01T12:00:00Z"))).toBe("GMT")
  })

  test("gives a UTC offset for a zone with no common abbreviation", () => {
    process.env["TZ"] = "Asia/Tokyo"
    expect(datetime_format_local_zone(new Date("2026-07-01T12:00:00Z"))).toBe("UTC+9")
  })

  test("names UTC itself", () => {
    process.env["TZ"] = "UTC"
    expect(datetime_format_local_zone(new Date("2026-07-01T12:00:00Z"))).toBe("UTC")
  })
})

describe("datetime_format_local_utc_offset", () => {
  afterEach(restore_tz)

  test("gives whole hours without minutes", () => {
    process.env["TZ"] = "Asia/Tokyo"
    expect(datetime_format_local_utc_offset(new Date("2026-07-01T12:00:00Z"))).toBe("UTC+9")
  })

  test("gives a negative offset with its minutes", () => {
    process.env["TZ"] = "America/St_Johns"
    expect(datetime_format_local_utc_offset(new Date("2026-01-01T12:00:00Z"))).toBe("UTC-3:30")
  })

  test("gives zero as a positive offset", () => {
    process.env["TZ"] = "UTC"
    expect(datetime_format_local_utc_offset(new Date("2026-07-01T12:00:00Z"))).toBe("UTC+0")
  })
})

describe("datetime_format_local_iso_ymd_hms_zone", () => {
  afterEach(restore_tz)

  test("follows the local reading with the zone name", () => {
    process.env["TZ"] = "Europe/London"
    expect(datetime_format_local_iso_ymd_hms_zone(new Date("2026-10-21T09:15:30Z"))).toBe("2026-10-21 10:15:30 BST")
  })
})

function iso(text: string): string | undefined {
  return datetime_parse_input(text)?.toISOString()
}

describe("datetime_parse_input", () => {
  afterEach(restore_tz)

  test("reads a date as local midnight", () => {
    process.env["TZ"] = "Europe/London"
    expect(iso("2026-07-01")).toBe("2026-06-30T23:00:00.000Z")
  })

  test("reads a date and time as local time, with a space or a T", () => {
    process.env["TZ"] = "Europe/London"
    expect(iso("2026-10-21 09:15")).toBe("2026-10-21T08:15:00.000Z")
    expect(iso("2026-10-21T09:15:30")).toBe("2026-10-21T08:15:30.000Z")
  })

  test("reads a winter time with no offset from UTC in London", () => {
    process.env["TZ"] = "Europe/London"
    expect(iso("2026-01-21 09:15")).toBe("2026-01-21T09:15:00.000Z")
  })

  test("honours a Z or an offset over the local zone", () => {
    process.env["TZ"] = "Asia/Tokyo"
    expect(iso("2026-10-21 09:15Z")).toBe("2026-10-21T09:15:00.000Z")
    expect(iso("2026-10-21T09:15:00+01:00")).toBe("2026-10-21T08:15:00.000Z")
    expect(iso("2026-10-21T09:15:00-03:30")).toBe("2026-10-21T12:45:00.000Z")
  })

  test("reads a time alone as that time today", () => {
    process.env["TZ"] = "Europe/London"
    const now = new Date()
    const expected = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 30, 0)
    expect(datetime_parse_input("09:30")?.getTime()).toBe(expected.getTime())
  })

  test("rejects an impossible date or time", () => {
    expect(iso("2026-02-30")).toBeUndefined()
    expect(iso("2026-13-01 09:00")).toBeUndefined()
    expect(iso("2026-10-21 24:00")).toBeUndefined()
    expect(iso("25:00")).toBeUndefined()
    expect(iso("2026-10-21 09:15+24:00")).toBeUndefined()
  })

  test("rejects a local time skipped when the clocks go forward", () => {
    process.env["TZ"] = "Europe/London"
    expect(iso("2026-03-29 01:30")).toBeUndefined()
  })

  test("rejects other forms", () => {
    expect(iso("")).toBeUndefined()
    expect(iso("yesterday")).toBeUndefined()
    expect(iso("2026-10-21 9:15")).toBeUndefined()
    expect(iso("21/10/2026")).toBeUndefined()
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
