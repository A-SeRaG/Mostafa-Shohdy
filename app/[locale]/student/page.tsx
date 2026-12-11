import { Suspense } from "react";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { SlotList, type SlotRow } from "@/components/slot-list";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function StudentPage({ params }: PageProps<"/[locale]/student">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("student");
  const tc = await getTranslations("common");

  return (
    <DashboardShell title={t("title")}>
      <Suspense fallback={<p className="text-muted">{tc("loading")}</p>}>
        <StudentDashboard />
      </Suspense>
    </DashboardShell>
  );
}

async function StudentDashboard() {
  const user = await requireRole("student");
  const locale = await getLocale();
  const t = await getTranslations("student");
  const ts = await getTranslations("status");
  const supabase = await createClient();

  const [{ data: subs }, { data: enrollments }, { data: payments }] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("id, status, period_end, sessions_quota, sessions_used, plans(name_ar, name_en)")
      .eq("student_id", user.id)
      .neq("status", "cancelled")
      .order("created_at", { ascending: false })
      .limit(1),
    supabase
      .from("enrollments")
      .select("id, teacher:profiles!enrollments_teacher_id_fkey(full_name), recurring_slots(weekday, start_time, duration_minutes)")
      .eq("student_id", user.id)
      .eq("status", "active"),
    supabase
      .from("payments")
      .select("id, amount, currency, status, paid_at, created_at")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const sub = subs?.[0];
  const plan = sub?.plans as unknown as { name_ar: string; name_en: string } | null;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card space-y-2">
        <h2 className="font-bold">{t("mySubscription")}</h2>
        {sub && plan ? (
          <dl className="space-y-1 text-sm">
            <div>{t("plan")}: {locale === "ar" ? plan.name_ar : plan.name_en}</div>
            <div>{t("status")}: {ts(sub.status)}</div>
            <div>{t("periodEnd")}: {formatDate(sub.period_end, locale)}</div>
            <div>{t("sessionsLeft")}: {Math.max(sub.sessions_quota - sub.sessions_used, 0)}</div>
          </dl>
        ) : (
          <p className="text-sm text-muted">{t("noSubscription")}</p>
        )}
        <Link href="/plans" className="btn-ghost">
          {sub ? t("renew") : t("browsePlans")}
        </Link>
      </section>

      <section className="card space-y-2">
        <h2 className="font-bold">{t("myTeacher")}</h2>
        {enrollments?.length ? (
          enrollments.map((e) => (
            <div key={e.id} className="space-y-1">
              <p className="font-semibold">
                {(e.teacher as unknown as { full_name: string } | null)?.full_name}
              </p>
              <SlotList slots={e.recurring_slots as SlotRow[]} />
            </div>
          ))
        ) : (
          <p className="text-sm text-muted">{t("noTeacher")}</p>
        )}
        <p className="text-xs text-muted">{t("nextSessionSoon")}</p>
      </section>

      <section className="card md:col-span-2">
        <h2 className="mb-2 font-bold">{t("payments")}</h2>
        <table className="table">
          <tbody>
            {(payments ?? []).map((p) => (
              <tr key={p.id}>
                <td>{formatDate(p.paid_at ?? p.created_at, locale)}</td>
                <td>{formatMoney(p.amount, p.currency, locale)}</td>
                <td>{ts(p.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
