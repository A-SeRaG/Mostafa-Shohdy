import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { signOut } from "@/app/[locale]/(auth)/actions";

export async function SiteHeader() {
  const t = await getTranslations("common");
  const locale = await getLocale();
  const other = locale === "ar" ? "en" : "ar";

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/" className="font-bold text-brand">
          {t("academy")}
        </Link>
        <nav className="flex gap-4 text-sm">
          <Link href="/">{t("home")}</Link>
          <Link href="/plans">{t("plans")}</Link>
        </nav>
        <div className="ms-auto flex items-center gap-3 text-sm">
          <Link href="/" locale={other} className="text-muted">
            {t("language")}
          </Link>
          <Suspense fallback={null}>
            <AuthLinks />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function AuthLinks() {
  const t = await getTranslations("common");
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <>
        <Link href="/login" className="btn-ghost">
          {t("login")}
        </Link>
        <Link href="/signup" className="btn">
          {t("signup")}
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href={homeFor(user.role)} className="btn-ghost">
        {t("dashboard")}
      </Link>
      <form action={signOut}>
        <button type="submit" className="text-muted hover:underline">
          {t("logout")}
        </button>
      </form>
    </>
  );
}
