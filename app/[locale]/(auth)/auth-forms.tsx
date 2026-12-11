"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { signIn, signUp, type AuthState } from "./actions";

function Message({ state }: { state: AuthState }) {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  if (!state) return null;
  if (state.info) return <p className="rounded-lg bg-teal-50 p-3 text-sm">{t(state.info)}</p>;
  if (state.error === "error") return <p className="text-sm text-red-700">{tc("error")}</p>;
  if (state.error) return <p className="text-sm text-red-700">{t(state.error)}</p>;
  return null;
}

export function LoginForm() {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState(signIn, null);

  return (
    <form action={action} className="card mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">{t("loginTitle")}</h1>
      <div>
        <label className="label" htmlFor="email">{t("email")}</label>
        <input className="input" id="email" name="email" type="email" required dir="ltr" />
      </div>
      <div>
        <label className="label" htmlFor="password">{t("password")}</label>
        <input className="input" id="password" name="password" type="password" required dir="ltr" />
      </div>
      <Message state={state} />
      <button className="btn w-full" disabled={pending}>{t("loginTitle")}</button>
      <p className="text-center text-sm text-muted">
        {t("noAccount")} <Link href="/signup" className="text-brand underline">{t("signupTitle")}</Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState(signUp, null);

  return (
    <form action={action} className="card mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">{t("signupTitle")}</h1>
      <div>
        <label className="label" htmlFor="fullName">{t("fullName")}</label>
        <input className="input" id="fullName" name="fullName" required minLength={2} />
      </div>
      <div>
        <label className="label" htmlFor="email">{t("email")}</label>
        <input className="input" id="email" name="email" type="email" required dir="ltr" />
      </div>
      <div>
        <label className="label" htmlFor="phone">{t("whatsapp")}</label>
        <input className="input" id="phone" name="phone" type="tel" dir="ltr" />
      </div>
      <div>
        <label className="label" htmlFor="password">{t("password")}</label>
        <input className="input" id="password" name="password" type="password" required minLength={8} dir="ltr" />
      </div>
      <Message state={state} />
      <button className="btn w-full" disabled={pending}>{t("signupTitle")}</button>
      <p className="text-center text-sm text-muted">
        {t("haveAccount")} <Link href="/login" className="text-brand underline">{t("loginTitle")}</Link>
      </p>
    </form>
  );
}
