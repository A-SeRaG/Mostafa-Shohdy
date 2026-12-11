// Pure domain logic for subscriptions: no I/O here, so it is easy to unit test.

export type SubscriptionStatus =
  | "pending"
  | "active"
  | "past_due"
  | "expired"
  | "cancelled";

export type SubscriptionEvent =
  | "payment_succeeded"
  | "renewal_paid"
  | "period_ended_unpaid"
  | "grace_ended"
  | "cancel";

// State machine: which event moves which status to which status.
const transitions: Record<
  SubscriptionStatus,
  Partial<Record<SubscriptionEvent, SubscriptionStatus>>
> = {
  pending: { payment_succeeded: "active", cancel: "cancelled" },
  active: {
    renewal_paid: "active",
    period_ended_unpaid: "past_due",
    cancel: "cancelled",
  },
  past_due: {
    payment_succeeded: "active",
    renewal_paid: "active",
    grace_ended: "expired",
    cancel: "cancelled",
  },
  expired: { payment_succeeded: "active" },
  cancelled: {},
};

export class InvalidTransitionError extends Error {
  constructor(from: SubscriptionStatus, event: SubscriptionEvent) {
    super(`Cannot apply "${event}" to a subscription in "${from}"`);
    this.name = "InvalidTransitionError";
  }
}

export function transition(
  from: SubscriptionStatus,
  event: SubscriptionEvent,
): SubscriptionStatus {
  const to = transitions[from][event];
  if (!to) throw new InvalidTransitionError(from, event);
  return to;
}

export function canTransition(
  from: SubscriptionStatus,
  event: SubscriptionEvent,
): boolean {
  return transitions[from][event] !== undefined;
}

/** Add calendar months in UTC, clamping to the last day of the target month (Jan 31 + 1 → Feb 28/29). */
export function addMonthsUtc(date: Date, months: number): Date {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + months;
  const targetYear = y + Math.floor(m / 12);
  const targetMonth = ((m % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const day = Math.min(date.getUTCDate(), lastDay);
  return new Date(
    Date.UTC(
      targetYear,
      targetMonth,
      day,
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds(),
    ),
  );
}

/**
 * The next billing period after a payment.
 * - Still running (period_end in the future): the new period starts at the old period_end.
 * - Lapsed or brand new: the new period starts when the payment is confirmed.
 * This matches the academy's FAQ rule.
 */
export function nextPeriod(
  paidAt: Date,
  currentPeriodEnd: Date | null,
): { start: Date; end: Date } {
  const start =
    currentPeriodEnd && currentPeriodEnd.getTime() > paidAt.getTime()
      ? currentPeriodEnd
      : paidAt;
  return { start, end: addMonthsUtc(start, 1) };
}

/** Sessions included in one monthly period: sessions/week × 4. */
export function monthlyQuota(sessionsPerWeek: number): number {
  return sessionsPerWeek * 4;
}
