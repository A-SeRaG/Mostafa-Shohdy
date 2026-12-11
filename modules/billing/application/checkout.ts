import "server-only";
import type { PaymentProvider } from "@/adapters/payment/types";
import type { CurrentUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export type CheckoutOutcome =
  | { ok: true; redirectUrl: string }
  | { ok: false; reason: "unavailable" | "plan_not_found" | "error" };

/**
 * Student picks a plan → we reuse their current subscription for that plan (renewal)
 * or create a pending one, add a pending payment, and send them to the provider.
 */
export async function startCheckout(
  user: CurrentUser,
  planId: string,
  provider: PaymentProvider,
  locale: string,
): Promise<CheckoutOutcome> {
  if (!provider.isConfigured()) return { ok: false, reason: "unavailable" };
  const db = createAdminClient();

  const { data: plan } = await db
    .from("plans")
    .select("id, name_en, price, currency, is_active")
    .eq("id", planId)
    .maybeSingle();
  if (!plan || !plan.is_active) return { ok: false, reason: "plan_not_found" };

  const { data: existing } = await db
    .from("subscriptions")
    .select("id")
    .eq("student_id", user.id)
    .eq("plan_id", plan.id)
    .in("status", ["pending", "active", "past_due", "expired"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let subscriptionId = existing?.id as string | undefined;
  if (!subscriptionId) {
    const { data: created, error } = await db
      .from("subscriptions")
      .insert({ student_id: user.id, plan_id: plan.id, status: "pending" })
      .select("id")
      .single();
    if (error) return { ok: false, reason: "error" };
    subscriptionId = created.id;
  }

  const { data: payment, error: payErr } = await db
    .from("payments")
    .insert({
      subscription_id: subscriptionId,
      amount: plan.price,
      currency: plan.currency,
      provider: provider.name,
      status: "pending",
    })
    .select("id")
    .single();
  if (payErr) return { ok: false, reason: "error" };

  const { data: profile } = await db
    .from("profiles")
    .select("phone_whatsapp")
    .eq("id", user.id)
    .single();

  try {
    const prefix = locale === "ar" ? "" : `/${locale}`;
    const { redirectUrl } = await provider.createCheckout({
      reference: payment.id,
      amountCents: Math.round(Number(plan.price) * 100),
      currency: plan.currency,
      itemName: plan.name_en,
      customer: {
        fullName: user.fullName || "Student",
        email: user.email ?? "",
        phone: profile?.phone_whatsapp ?? "",
      },
      returnUrl: `${env.appUrl()}${prefix}/checkout/result`,
      notificationUrl: `${env.appUrl()}/api/webhooks/${provider.name}`,
    });
    return { ok: true, redirectUrl };
  } catch (e) {
    console.error(e);
    await db.from("payments").update({ status: "failed" }).eq("id", payment.id);
    return { ok: false, reason: "error" };
  }
}
