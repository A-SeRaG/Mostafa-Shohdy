import { Suspense } from "react";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/format";
import { choosePlan } from "./actions";

export default async function PlansPage({ params }: PageProps<"/[locale]/plans">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("plans");
  const tc = await getTranslations("common");

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <Suspense fallback={<p className="text-muted">{tc("loading")}</p>}>
        <PlanList />
      </Suspense>
    </div>
  );
}

async function PlanList() {
  const locale = await getLocale();
  const t = await getTranslations("plans");
  const tc = await getTranslations("common");
  const supabase = await createClient();
  const { data: plans } = await supabase
    .from("plans")
    .select("id, name_ar, name_en, description_ar, description_en, sessions_per_week, session_minutes, price, currency")
    .eq("is_active", true)
    .order("sort_order");

  if (!plans?.length) return <p className="text-muted">{tc("noData")}</p>;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {plans.map((p) => (
        <div key={p.id} className="card flex flex-col gap-3">
          <h2 className="text-xl font-bold">{locale === "ar" ? p.name_ar : p.name_en}</h2>
          <p className="text-muted">{locale === "ar" ? p.description_ar : p.description_en}</p>
          <p className="text-2xl font-bold text-brand">
            {formatMoney(p.price, p.currency, locale)}{" "}
            <span className="text-sm font-normal text-muted">{tc("perMonth")}</span>
          </p>
          <ul className="text-sm">
            <li>{tc("sessionsPerWeek", { count: p.sessions_per_week })}</li>
            <li>{tc("minutes", { count: p.session_minutes })}</li>
          </ul>
          <form action={choosePlan} className="mt-auto">
            <input type="hidden" name="planId" value={p.id} />
            <button className="btn w-full">{t("choose")}</button>
          </form>
        </div>
      ))}
    </div>
  );
}
