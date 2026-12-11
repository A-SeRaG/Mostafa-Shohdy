"use server";

import { redirect as nextRedirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { paymob } from "@/adapters/payment/paymob";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { startCheckout } from "@/modules/billing/application/checkout";

export async function choosePlan(formData: FormData) {
  const locale = await getLocale();
  const planId = z.uuid().safeParse(formData.get("planId"));
  if (!planId.success) return;

  const user = await getCurrentUser();
  if (!user) {
    redirect({ href: "/login", locale });
    return;
  }
  if (user.role !== "student") {
    redirect({ href: `/${user.role}`, locale });
    return;
  }

  const outcome = await startCheckout(user, planId.data, paymob, locale);
  if (outcome.ok) nextRedirect(outcome.redirectUrl);

  redirect({ href: `/checkout/result?error=${outcome.reason}`, locale });
}
