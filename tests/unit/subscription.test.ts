import { describe, expect, it } from "vitest";
import {
  InvalidTransitionError,
  addMonthsUtc,
  monthlyQuota,
  nextPeriod,
  transition,
} from "@/modules/billing/domain/subscription";

describe("subscription state machine", () => {
  it("activates a pending subscription on payment", () => {
    expect(transition("pending", "payment_succeeded")).toBe("active");
  });

  it("moves an unpaid active subscription to past_due, then expired", () => {
    expect(transition("active", "period_ended_unpaid")).toBe("past_due");
    expect(transition("past_due", "grace_ended")).toBe("expired");
  });

  it("reactivates an expired subscription on payment", () => {
    expect(transition("expired", "payment_succeeded")).toBe("active");
  });

  it("rejects invalid transitions", () => {
    expect(() => transition("cancelled", "payment_succeeded")).toThrow(
      InvalidTransitionError,
    );
    expect(() => transition("pending", "grace_ended")).toThrow(
      InvalidTransitionError,
    );
  });
});

describe("addMonthsUtc", () => {
  it("clamps to the end of shorter months", () => {
    expect(addMonthsUtc(new Date("2026-01-31T10:00:00Z"), 1).toISOString()).toBe(
      "2026-02-28T10:00:00.000Z",
    );
    expect(addMonthsUtc(new Date("2028-01-31T10:00:00Z"), 1).toISOString()).toBe(
      "2028-02-29T10:00:00.000Z",
    );
  });

  it("rolls over the year", () => {
    expect(addMonthsUtc(new Date("2026-12-15T00:00:00Z"), 1).toISOString()).toBe(
      "2027-01-15T00:00:00.000Z",
    );
  });
});

describe("nextPeriod", () => {
  const paidAt = new Date("2026-12-11T12:00:00Z");

  it("starts at payment time for a new or lapsed subscription", () => {
    const p = nextPeriod(paidAt, null);
    expect(p.start).toEqual(paidAt);
    expect(p.end.toISOString()).toBe("2027-01-11T12:00:00.000Z");

    const lapsed = nextPeriod(paidAt, new Date("2026-12-01T00:00:00Z"));
    expect(lapsed.start).toEqual(paidAt);
  });

  it("continues from the current period end when renewing early", () => {
    const end = new Date("2026-12-20T00:00:00Z");
    const p = nextPeriod(paidAt, end);
    expect(p.start).toEqual(end);
    expect(p.end.toISOString()).toBe("2027-01-20T00:00:00.000Z");
  });
});

describe("monthlyQuota", () => {
  it("is four weeks of sessions", () => {
    expect(monthlyQuota(3)).toBe(12);
  });
});
