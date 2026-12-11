import { setRequestLocale } from "next-intl/server";
import { LoginForm } from "../auth-forms";

export default async function LoginPage({ params }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LoginForm />;
}
