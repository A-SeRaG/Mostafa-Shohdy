import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  const steps = [t("step1"), t("step2"), t("step3"), t("step4")];

  return (
    <div className="space-y-12">
      <section className="py-10 text-center">
        <h1 className="text-4xl font-bold">{t("title")}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{t("subtitle")}</p>
        <Link href="/plans" className="btn mt-8 px-6 py-3 text-base">
          {t("cta")}
        </Link>
      </section>

      <ol className="grid gap-4 md:grid-cols-4">
        {steps.map((step, i) => (
          <li key={step} className="card">
            <span className="text-2xl font-bold text-brand">{i + 1}</span>
            <p className="mt-2">{step}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
