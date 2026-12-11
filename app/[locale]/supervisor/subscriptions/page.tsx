import { Suspense } from "react";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { ManualPaymentForm } from "../forms";
import { supervisorNav } from "../nav";

export default async function SubscriptionsPage({ params }: PageProps<"/[locale]/supervisor/subscriptions">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("supervisor");
  const tc = await getTranslations("common");

  return (
    <DashboardShell title={t("subscriptions")} nav={await supervisorNav()}>
      <Suspense fallback={<p className="text-muted">{tc("loading")}</p>}>
        <Subscriptions />
      </Suspense>
    </DashboardShell>
  );
}

type Row = {
  id: string;
  status: string;
  period_end: string | null;
  student: { full_name: string } | null;
  plans: { name_ar: string; name_en: string; price: number; currency: string } | null;
};

async function Subscriptions() {
  await requireRole("supervisor");
  const locale = await getLocale();
  const t = await getTranslations("supervisor");
  const ts = await getTranslations("status");
  const st = await getTranslations("student");
  const db = await createClient();

  const { data } = await db
    .from("subscriptions")
    .select("id, status, period_end, student:profiles!subscriptions_student_id_fkey(full_name), plans(name_ar, name_en, price, currency)")
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as unknown as Row[];

  const planName = (r: Row) => (locale === "ar" ? r.plans?.name_ar : r.plans?.name_en) ?? "";

  return (
    <div className="space-y-4">
      {rows.length > 0 && (
        <ManualPaymentForm
          subscriptions={rows.map((r) => ({
            id: r.id,
            label: `${r.student?.full_name ?? "—"} · ${planName(r)} · ${ts(r.status)}`,
            price: Number(r.plans?.price ?? 0),
          }))}
        />
      )}
      <section className="card">
        <table className="table">
          <thead>
            <tr>
              <th>{t("student")}</th>
              <th>{st("plan")}</th>
              <th>{t("price")}</th>
              <th>{st("status")}</th>
              <th>{st("periodEnd")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.student?.full_name}</td>
                <td>{planName(r)}</td>
                <td>{r.plans ? formatMoney(r.plans.price, r.plans.currency, locale) : "—"}</td>
                <td>{ts(r.status)}</td>
                <td>{formatDate(r.period_end, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
