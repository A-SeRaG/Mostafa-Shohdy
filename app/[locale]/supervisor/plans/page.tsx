import { Suspense } from "react";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { togglePlan } from "../actions";
import { PlanForm } from "../forms";
import { supervisorNav } from "../nav";

export default async function PlansAdminPage({ params }: PageProps<"/[locale]/supervisor/plans">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("supervisor");
  const tc = await getTranslations("common");

  return (
    <DashboardShell title={t("plans")} nav={await supervisorNav()}>
      <Suspense fallback={<p className="text-muted">{tc("loading")}</p>}>
        <PlansTable />
      </Suspense>
    </DashboardShell>
  );
}

async function PlansTable() {
  await requireRole("supervisor");
  const locale = await getLocale();
  const t = await getTranslations("supervisor");
  const db = await createClient();
  const { data: plans } = await db
    .from("plans")
    .select("id, slug, name_ar, name_en, sessions_per_week, session_minutes, price, currency, is_active")
    .order("sort_order");

  return (
    <div className="space-y-4">
      <section className="card">
        <table className="table">
          <thead>
            <tr>
              <th>{t("name")}</th>
              <th>{t("sessionsWeek")}</th>
              <th>{t("minutes")}</th>
              <th>{t("price")}</th>
              <th>{t("active")}</th>
            </tr>
          </thead>
          <tbody>
            {(plans ?? []).map((p) => (
              <tr key={p.id}>
                <td>{locale === "ar" ? p.name_ar : p.name_en}</td>
                <td>{p.sessions_per_week}</td>
                <td>{p.session_minutes}</td>
                <td>{formatMoney(p.price, p.currency, locale)}</td>
                <td>
                  <form action={togglePlan}>
                    <input type="hidden" name="planId" value={p.id} />
                    <button className="btn-ghost">{p.is_active ? "✓" : "✗"} {t("toggle")}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <PlanForm />
    </div>
  );
}
