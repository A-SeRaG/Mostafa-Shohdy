"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { applySuccessfulPayment } from "@/modules/billing/application/payments";
import { enrollStudent } from "@/modules/scheduling/application/enroll";

export type ActionState = { ok?: boolean; error?: "invalid" | "conflict" | "error" } | null;

async function audit(actorId: string, action: string, entity: string, entityId: string, diff?: unknown) {
  await createAdminClient()
    .from("audit_log")
    .insert({ actor_id: actorId, action, entity, entity_id: entityId, diff: diff ?? null });
}

// ───────── users ─────────
const roleSchema = z.object({
  userId: z.uuid(),
  role: z.enum(["student", "teacher", "supervisor"]),
});

export async function changeRole(formData: FormData) {
  const me = await requireRole("supervisor");
  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const db = await createClient();
  await db.from("profiles").update({ role: parsed.data.role }).eq("id", parsed.data.userId);
  if (parsed.data.role === "teacher") {
    await db
      .from("teacher_profiles")
      .upsert({ user_id: parsed.data.userId }, { onConflict: "user_id", ignoreDuplicates: true });
  }
  await audit(me.id, "change_role", "profiles", parsed.data.userId, { role: parsed.data.role });
  revalidatePath("/[locale]/supervisor/users", "page");
}

// ───────── plans ─────────
const planSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]{2,40}$/),
  nameAr: z.string().trim().min(2),
  nameEn: z.string().trim().min(2),
  sessionsPerWeek: z.coerce.number().int().min(1).max(14),
  sessionMinutes: z.coerce.number().int().min(10).max(180),
  price: z.coerce.number().min(0),
});

export async function createPlan(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireRole("supervisor");
  const parsed = planSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };
  const p = parsed.data;
  const db = await createClient();
  const { data, error } = await db
    .from("plans")
    .insert({
      slug: p.slug,
      name_ar: p.nameAr,
      name_en: p.nameEn,
      sessions_per_week: p.sessionsPerWeek,
      session_minutes: p.sessionMinutes,
      price: p.price,
    })
    .select("id")
    .single();
  if (error) return { error: "error" };
  await audit(me.id, "create_plan", "plans", data.id, p);
  revalidatePath("/[locale]/supervisor/plans", "page");
  return { ok: true };
}

export async function togglePlan(formData: FormData) {
  const me = await requireRole("supervisor");
  const id = z.uuid().safeParse(formData.get("planId"));
  if (!id.success) return;
  const db = await createClient();
  const { data } = await db.from("plans").select("is_active").eq("id", id.data).single();
  if (!data) return;
  await db.from("plans").update({ is_active: !data.is_active }).eq("id", id.data);
  await audit(me.id, "toggle_plan", "plans", id.data, { is_active: !data.is_active });
  revalidatePath("/[locale]/supervisor/plans", "page");
}

// ───────── enrollments ─────────
export async function createEnrollment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireRole("supervisor");
  const weekdays = formData.getAll("weekday");
  const times = formData.getAll("time");
  const durations = formData.getAll("duration");
  const slots = times
    .map((time, i) => ({
      weekday: weekdays[i],
      startTime: String(time),
      durationMinutes: durations[i],
    }))
    .filter((s) => s.startTime);

  const outcome = await enrollStudent({
    studentId: String(formData.get("studentId") ?? ""),
    teacherId: String(formData.get("teacherId") ?? ""),
    // validated by zod inside the use case
    slots: slots as never,
  });
  if (!outcome.ok) return { error: outcome.reason };
  await audit(me.id, "create_enrollment", "enrollments", outcome.enrollmentId);
  revalidatePath("/[locale]/supervisor/enrollments", "page");
  return { ok: true };
}

export async function endEnrollment(formData: FormData) {
  const me = await requireRole("supervisor");
  const id = z.uuid().safeParse(formData.get("enrollmentId"));
  if (!id.success) return;
  const db = await createClient();
  await db.from("enrollments").update({ status: "ended" }).eq("id", id.data);
  await audit(me.id, "end_enrollment", "enrollments", id.data);
  revalidatePath("/[locale]/supervisor/enrollments", "page");
}

// ───────── payments ─────────
const manualPaymentSchema = z.object({
  subscriptionId: z.uuid(),
  amount: z.coerce.number().positive(),
});

export async function recordManualPayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireRole("supervisor");
  const parsed = manualPaymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  const db = createAdminClient();
  const { data: payment, error } = await db
    .from("payments")
    .insert({
      subscription_id: parsed.data.subscriptionId,
      amount: parsed.data.amount,
      provider: "manual",
      status: "pending",
      recorded_by: me.id,
    })
    .select("id")
    .single();
  if (error) return { error: "error" };

  await applySuccessfulPayment({ paymentId: payment.id, providerRef: null, db });
  await audit(me.id, "manual_payment", "payments", payment.id, parsed.data);
  revalidatePath("/[locale]/supervisor/subscriptions", "page");
  return { ok: true };
}
