import { setRequestLocale } from "next-intl/server";
import { SignupForm } from "../auth-forms";

export default async function SignupPage({ params }: PageProps<"/[locale]/signup">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SignupForm />;
}
