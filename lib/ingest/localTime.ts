// Convert a local wall-clock date+time in an IANA timezone to a UTC ISO
// instant. Date-only source data ("2027-03-18") means the 18th in the
// event's own city; storing it as midnight UTC renders as the 17th in
// US timezones, so all-day rows go through here instead.
export function localWallToUtcIso(
  date: string,
  time: string,
  timeZone: string
): string | null {
  const guess = Date.parse(`${date}T${time}Z`);
  if (Number.isNaN(guess)) return null;
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const parts = Object.fromEntries(
      fmt
        .formatToParts(new Date(guess))
        .filter((p) => p.type !== "literal")
        .map((p) => [p.type, p.value])
    );
    const hour = parts.hour === "24" ? "00" : parts.hour;
    const asUtc = Date.parse(
      `${parts.year}-${parts.month}-${parts.day}T${hour}:${parts.minute}:${parts.second}Z`
    );
    if (Number.isNaN(asUtc)) return null;
    return new Date(guess - (asUtc - guess)).toISOString();
  } catch {
    return null;
  }
}

// The all-day signature produced by date-only source data: exactly midnight
// UTC on the start (and exactly 23:59:59 UTC on the end, when present).
export function utcMidnightDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const m = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.000)?(?:Z|\+00:00)$/.exec(iso);
  return m ? m[1] : null;
}

export function utcDayEndDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const m = /^(\d{4}-\d{2}-\d{2})T23:59:59(?:\.000)?(?:Z|\+00:00)$/.exec(iso);
  return m ? m[1] : null;
}
