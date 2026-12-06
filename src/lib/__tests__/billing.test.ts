import { describe, it, expect } from "vitest";
import {
  defaultBillingRange,
  resolveBillingRange,
  parseSavedBillingRange,
  dateKeyToLocalDate,
  localDateToKey,
} from "@/lib/billing";

const NOW = new Date("2026-12-05T12:00:00Z");

describe("defaultBillingRange", () => {
  it("returns the full current UTC month", () => {
    const r = defaultBillingRange(NOW);
    expect(r.from.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(r.to.toISOString()).toBe("2026-12-31T00:00:00.000Z");
    expect(r.fromKey).toBe("2026-12-01");
    expect(r.toKey).toBe("2026-12-31");
    expect(r.label).toBe("1 Dec – 31 Dec 2026");
  });

  it("handles leap-year February", () => {
    const r = defaultBillingRange(new Date("2024-02-10T00:00:00Z"));
    expect(r.to.toISOString()).toBe("2024-02-29T00:00:00.000Z");
  });
});

describe("resolveBillingRange", () => {
  it("uses a valid supplied range", () => {
    const r = resolveBillingRange("2026-11-03", "2026-11-28", NOW);
    expect(r.from.toISOString()).toBe("2026-11-03T00:00:00.000Z");
    expect(r.to.toISOString()).toBe("2026-11-28T00:00:00.000Z");
    expect(r.label).toBe("3 Nov – 28 Nov 2026");
  });

  it("falls back to the current month for missing params", () => {
    const r = resolveBillingRange(null, null, NOW);
    expect(r.fromKey).toBe("2026-12-01");
    expect(r.toKey).toBe("2026-12-31");
  });

  it("falls back for a reversed range", () => {
    const r = resolveBillingRange("2026-11-28", "2026-11-03", NOW);
    expect(r.fromKey).toBe("2026-12-01");
  });

  it("falls back for invalid dates", () => {
    const r = resolveBillingRange("2026-02-31", "2026-03-01", NOW);
    expect(r.fromKey).toBe("2026-12-01");
  });

  it("labels a cross-year range with both years", () => {
    const r = resolveBillingRange("2026-12-20", "2027-01-05", NOW);
    expect(r.label).toBe("20 Dec 2026 – 5 Jan 2027");
  });

  it("labels a single-day range once", () => {
    const r = resolveBillingRange("2026-12-05", "2026-12-05", NOW);
    expect(r.label).toBe("5 Dec 2026");
  });
});

describe("parseSavedBillingRange", () => {
  it("reads a stored range", () => {
    expect(parseSavedBillingRange("2026-11-01:2026-11-30")).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  it("ignores missing, malformed and partial values", () => {
    expect(parseSavedBillingRange(undefined)).toBeNull();
    expect(parseSavedBillingRange("")).toBeNull();
    expect(parseSavedBillingRange("nope")).toBeNull();
    expect(parseSavedBillingRange("2026-11-01")).toBeNull();
    expect(parseSavedBillingRange("2026-11-01:2026-11-30:extra")).toBeNull();
  });

  it("ignores reversed and impossible dates", () => {
    expect(parseSavedBillingRange("2026-11-30:2026-11-01")).toBeNull();
    expect(parseSavedBillingRange("2026-02-31:2026-03-01")).toBeNull();
  });
});

describe("date key <-> local date", () => {
  it("parses a key into local midnight without shifting the calendar date", () => {
    const date = dateKeyToLocalDate("2026-12-01");
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(1);
    expect(date.getHours()).toBe(0);
    expect(localDateToKey(date)).toBe("2026-12-01");
  });

  it("round-trips leap day", () => {
    expect(localDateToKey(dateKeyToLocalDate("2024-02-29"))).toBe("2024-02-29");
  });

  it("pads single-digit months and days", () => {
    expect(localDateToKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});