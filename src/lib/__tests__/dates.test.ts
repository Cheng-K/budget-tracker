import { describe, it, expect } from "vitest";
import { formatDateLabel } from "@/lib/dates";

describe("formatDateLabel", () => {
  it("formats a date key as a short readable date", () => {
    expect(formatDateLabel("2026-12-06")).toBe("6 Dec 2026");
  });
});