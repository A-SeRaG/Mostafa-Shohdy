import { Suspense } from "react";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { DashboardShell, Stat } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { supervisorNav } from "./nav";

export default async function SupervisorPage({ params }: PageProps<"/[locale]/supervisor">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("supervisor");
  const tc = await getTranslations("common");

  return (
    <DashboardShell title={t("title")} nav={await supervisorNav()}>
      <Suspense fallback={<p className="text-muted">{tc("loading")}</p>}>
        <Overview />
      </Suspense>
    </DashboardShell>
  );
}

async function Overview() {
  await requireRole("supervisor");
  const locale = await getLocale();
  const t = await getTranslations("supervisor");
  const db = await createClient();

  const now = new Date();
  const in7 = new Date(now.getTime() + 7 * 864e5).toISOString();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

  const [active, teachers, expiring, paid] = await Promise.all([
    db.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
    db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "teacher"),
    db
      .from("subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .lte("period_end", in7),
    db.from("payments").select("amount").eq("status", "succeeded").gte("paid_at", monthStart),
  ]);

  const revenue = (paid.data ?? []).reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Stat label={t("activeStudents")} value={active.count ?? 0} />
      <Stat label={t("teachers")} value={teachers.count ?? 0} />
      <Stat label={t("expiringSoon")} value={expiring.count ?? 0} />
      <Stat label={t("revenueMonth")} value={formatMoney(revenue, "EGP", locale)} />
    </div>
  );
}
