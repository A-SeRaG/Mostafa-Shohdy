import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  canTransition,
  monthlyQuota,
  nextPeriod,
  transition,
  type SubscriptionStatus,
} from "../domain/subscription";

type Db = ReturnType<typeof createAdminClient>;

/**
 * Marks a pending payment as succeeded and extends its subscription by one period.
 * Idempotent: the conditional update (status = 'pending') means a replayed webhook does nothing.
 */
export async function applySuccessfulPayment(args: {
  paymentId: string;
  providerRef: string | null;
  paidAt?: Date;
  amountCents?: number;
  raw?: unknown;
  db?: Db;
}): Promise<{ applied: boolean }> {
  const db = args.db ?? createAdminClient();
  const paidAt = args.paidAt ?? new Date();

  // Never activate a subscription for a payment whose amount doesn't match what we asked for.
  if (args.amountCents !== undefined) {
    const { data: expected } = await db
      .from("payments")
      .select("amount")
      .eq("id", args.paymentId)
      .maybeSingle();
    if (expected && Math.round(Number(expected.amount) * 100) !== args.amountCents) {
      await db.from("domain_events").insert({
        type: "PaymentAmountMismatch",
        payload: { payment_id: args.paymentId, received_cents: args.amountCents },
      });
      return { applied: false };
    }
  }

  const { data: payment, error } = await db
    .from("payments")
    .update({
      status: "succeeded",
      provider_ref: args.providerRef,
      paid_at: paidAt.toISOString(),
      raw: args.raw ?? null,
    })
    .eq("id", args.paymentId)
    .eq("status", "pending")
    .select("id, subscription_id")
    .maybeSingle();
  if (error) throw error;
  if (!payment) return { applied: false }; // already processed or unknown

  const { data: sub, error: subErr } = await db
    .from("subscriptions")
    .select("id, status, period_end, plans(sessions_per_week)")
    .eq("id", payment.subscription_id)
    .single();
  if (subErr) throw subErr;

  const status = sub.status as SubscriptionStatus;
  const event = status === "active" ? "renewal_paid" : "payment_succeeded";
  if (!canTransition(status, event)) {
    // e.g. a cancelled subscription was paid: keep the money recorded, flag for a human.
    await db.from("domain_events").insert({
      type: "PaymentNeedsReview",
      payload: { payment_id: payment.id, subscription_id: sub.id, status },
    });
    return { applied: true };
  }

  const period = nextPeriod(paidAt, sub.period_end ? new Date(sub.period_end) : null);
  const plan = sub.plans as unknown as { sessions_per_week: number } | null;

  const { error: updErr } = await db
    .from("subscriptions")
    .update({
      status: transition(status, event),
      period_start: period.start.toISOString(),
      period_end: period.end.toISOString(),
      sessions_quota: monthlyQuota(plan?.sessions_per_week ?? 0),
      sessions_used: 0,
      reschedules_used: 0,
    })
    .eq("id", sub.id);
  if (updErr) throw updErr;

  await db.from("domain_events").insert({
    type: "PaymentSucceeded",
    payload: { payment_id: payment.id, subscription_id: sub.id },
  });
  return { applied: true };
}

export async function markPaymentFailed(paymentId: string, providerRef: string, raw: unknown) {
  const db = createAdminClient();
  await db
    .from("payments")
    .update({ status: "failed", provider_ref: providerRef, raw })
    .eq("id", paymentId)
    .eq("status", "pending");
}
