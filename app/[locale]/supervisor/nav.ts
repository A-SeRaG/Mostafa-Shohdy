import { getTranslations } from "next-intl/server";

export async function supervisorNav() {
  const t = await getTranslations("supervisor");
  return [
    { href: "/supervisor", label: t("overview") },
    { href: "/supervisor/users", label: t("users") },
    { href: "/supervisor/plans", label: t("plans") },
    { href: "/supervisor/enrollments", label: t("enrollments") },
    { href: "/supervisor/subscriptions", label: t("subscriptions") },
  ];
}
