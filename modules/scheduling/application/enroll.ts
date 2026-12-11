import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { findConflict, type WeeklySlot } from "../domain/weekly-slots";

export const enrollmentSchema = z.object({
  studentId: z.uuid(),
  teacherId: z.uuid(),
  slots: z
    .array(
      z.object({
        weekday: z.coerce.number().int().min(0).max(6),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        durationMinutes: z.coerce.number().int().min(10).max(180),
      }),
    )
    .min(1)
    .max(14),
});

export type EnrollmentInput = z.infer<typeof enrollmentSchema>;

export type EnrollOutcome =
  | { ok: true; enrollmentId: string }
  | { ok: false; reason: "invalid" | "conflict" | "error" };

type SlotRow = {
  weekday: number;
  start_time: string;
  duration_minutes: number;
};

const toSlot = (r: SlotRow): WeeklySlot => ({
  weekday: r.weekday,
  startTime: r.start_time.slice(0, 5),
  durationMinutes: r.duration_minutes,
});

/** Supervisor assigns a student to a teacher with fixed weekly times. Runs under the supervisor's RLS. */
export async function enrollStudent(input: EnrollmentInput): Promise<EnrollOutcome> {
  const parsed = enrollmentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { studentId, teacherId, slots } = parsed.data;
  const db = await createClient();

  const { data: people } = await db
    .from("profiles")
    .select("id, role")
    .in("id", [studentId, teacherId]);
  const roleOf = new Map((people ?? []).map((p) => [p.id, p.role]));
  if (roleOf.get(studentId) !== "student" || roleOf.get(teacherId) !== "teacher") {
    return { ok: false, reason: "invalid" };
  }

  // Existing weekly slots of this teacher and this student, across their active enrollments.
  const { data: existing, error: exErr } = await db
    .from("recurring_slots")
    .select("weekday, start_time, duration_minutes, enrollments!inner(student_id, teacher_id, status)")
    .eq("enrollments.status", "active")
    .or(`teacher_id.eq.${teacherId},student_id.eq.${studentId}`, {
      referencedTable: "enrollments",
    });
  if (exErr) return { ok: false, reason: "error" };

  if (findConflict(slots, (existing ?? []).map(toSlot))) {
    return { ok: false, reason: "conflict" };
  }

  const { data: sub } = await db
    .from("subscriptions")
    .select("id")
    .eq("student_id", studentId)
    .in("status", ["active", "past_due"])
    .order("period_end", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: enrollment, error } = await db
    .from("enrollments")
    .insert({ student_id: studentId, teacher_id: teacherId, subscription_id: sub?.id ?? null })
    .select("id")
    .single();
  if (error) return { ok: false, reason: error.code === "23505" ? "conflict" : "error" };

  const { error: slotErr } = await db.from("recurring_slots").insert(
    slots.map((s) => ({
      enrollment_id: enrollment.id,
      weekday: s.weekday,
      start_time: s.startTime,
      duration_minutes: s.durationMinutes,
    })),
  );
  if (slotErr) {
    await db.from("enrollments").delete().eq("id", enrollment.id);
    return { ok: false, reason: "error" };
  }

  return { ok: true, enrollmentId: enrollment.id };
}
