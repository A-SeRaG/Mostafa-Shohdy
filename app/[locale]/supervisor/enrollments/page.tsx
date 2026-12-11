import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { SlotList, type SlotRow } from "@/components/slot-list";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { endEnrollment } from "../actions";
import { EnrollmentForm } from "../forms";
import { supervisorNav } from "../nav";

export default async function EnrollmentsPage({ params }: PageProps<"/[locale]/supervisor/enrollments">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("supervisor");
  const tc = await getTranslations("common");

  return (
    <DashboardShell title={t("enrollments")} nav={await supervisorNav()}>
      <Suspense fallback={<p className="text-muted">{tc("loading")}</p>}>
        <Enrollments />
      </Suspense>
    </DashboardShell>
  );
}

type Name = { full_name: string } | null;

async function Enrollments() {
  await requireRole("supervisor");
  const t = await getTranslations("supervisor");
  const db = await createClient();

  const [{ data: students }, { data: teachers }, { data: enrollments }] = await Promise.all([
    db.from("profiles").select("id, full_name").eq("role", "student").order("full_name"),
    db.from("profiles").select("id, full_name").eq("role", "teacher").order("full_name"),
    db
      .from("enrollments")
      .select(
        "id, student:profiles!enrollments_student_id_fkey(full_name), teacher:profiles!enrollments_teacher_id_fkey(full_name), recurring_slots(weekday, start_time, duration_minutes)",
      )
      .eq("status", "active")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-4">
      {teachers?.length ? (
        <EnrollmentForm students={students ?? []} teachers={teachers} />
      ) : (
        <p className="card text-sm text-muted">{t("noTeachers")}</p>
      )}
      <section className="card">
        <table className="table">
          <thead>
            <tr>
              <th>{t("student")}</th>
              <th>{t("teacher")}</th>
              <th>{t("slots")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(enrollments ?? []).map((e) => (
              <tr key={e.id}>
                <td className="align-top">{(e.student as unknown as Name)?.full_name}</td>
                <td className="align-top">{(e.teacher as unknown as Name)?.full_name}</td>
                <td><SlotList slots={e.recurring_slots as SlotRow[]} /></td>
                <td className="align-top">
                  <form action={endEnrollment}>
                    <input type="hidden" name="enrollmentId" value={e.id} />
                    <button className="btn-ghost">{t("end")}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
