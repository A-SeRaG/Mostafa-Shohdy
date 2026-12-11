import { describe, expect, it } from "vitest";
import {
  findConflict,
  parseTime,
  slotsOverlap,
} from "@/modules/scheduling/domain/weekly-slots";

describe("parseTime", () => {
  it("parses HH:MM and HH:MM:SS", () => {
    expect(parseTime("17:30")).toBe(1050);
    expect(parseTime("07:05:00")).toBe(425);
  });
  it("rejects invalid times", () => {
    expect(() => parseTime("24:00")).toThrow();
    expect(() => parseTime("abc")).toThrow();
  });
});

describe("slotsOverlap", () => {
  const mon1730 = { weekday: 1, startTime: "17:30", durationMinutes: 35 };

  it("detects overlap on the same day", () => {
    expect(
      slotsOverlap(mon1730, { weekday: 1, startTime: "17:50", durationMinutes: 25 }),
    ).toBe(true);
  });

  it("treats back-to-back slots as free", () => {
    expect(
      slotsOverlap(mon1730, { weekday: 1, startTime: "18:05", durationMinutes: 25 }),
    ).toBe(false);
  });

  it("ignores other days", () => {
    expect(
      slotsOverlap(mon1730, { weekday: 2, startTime: "17:30", durationMinutes: 35 }),
    ).toBe(false);
  });

  it("handles a Saturday-night slot that crosses into Sunday", () => {
    const satLate = { weekday: 6, startTime: "23:45", durationMinutes: 30 };
    const sunEarly = { weekday: 0, startTime: "00:00", durationMinutes: 25 };
    expect(slotsOverlap(satLate, sunEarly)).toBe(true);
  });
});

describe("findConflict", () => {
  it("finds conflicts within the candidate set and against existing slots", () => {
    const a = { weekday: 3, startTime: "10:00", durationMinutes: 45 };
    const b = { weekday: 3, startTime: "10:30", durationMinutes: 45 };
    expect(findConflict([a, b], [])).toEqual([a, b]);
    expect(findConflict([a], [b])).toEqual([a, b]);
    expect(
      findConflict([a], [{ weekday: 4, startTime: "10:00", durationMinutes: 45 }]),
    ).toBeNull();
  });
});
