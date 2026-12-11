import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { SlotList, type SlotRow } from "@/components/slot-list";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function TeacherPage({ params }: PageProps<"/[locale]/teacher">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teacher");
  const tc = await getTranslations("common");

  return (
    <DashboardShell title={t("title")}>
      <Suspense fallback={<p className="text-muted">{tc("loading")}</p>}>
        <TeacherStudents />
      </Suspense>
    </DashboardShell>
  );
}

async function TeacherStudents() {
  const user = await requireRole("teacher");
  const t = await getTranslations("teacher");
  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("id, student:profiles!enrollments_student_id_fkey(full_name), recurring_slots(weekday, start_time, duration_minutes)")
    .eq("teacher_id", user.id)
    .eq("status", "active");

  return (
    <section className="card">
      <h2 className="mb-3 font-bold">{t("myStudents")}</h2>
      {enrollments?.length ? (
        <table className="table">
          <thead>
            <tr>
              <th>{t("student")}</th>
              <th>{t("schedule")}</th>
            </tr>
          </thead>
          <tbody>
            {enrollments.map((e) => (
              <tr key={e.id}>
                <td className="align-top font-semibold">
                  {(e.student as unknown as { full_name: string } | null)?.full_name}
                </td>
                <td>
                  <SlotList slots={e.recurring_slots as SlotRow[]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-sm text-muted">{t("noStudents")}</p>
      )}
    </section>
  );
}
