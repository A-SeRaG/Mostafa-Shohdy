import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

// Paymob sends the student back here. We show a neutral message:
// the subscription is activated only by the signed webhook, never by this page.
export default async function CheckoutResultPage({
  params,
  searchParams,
}: PageProps<"/[locale]/checkout/result">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="card mx-auto max-w-lg space-y-4 text-center">
      <Suspense fallback={null}>
        <Message searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Message({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("checkout");
  const tc = await getTranslations("common");
  const { error } = await searchParams;

  return (
    <>
      <p>{error === "unavailable" ? t("unavailable") : error ? tc("error") : t("processing")}</p>
      <Link href="/student" className="btn">
        {t("back")}
      </Link>
    </>
  );
}
