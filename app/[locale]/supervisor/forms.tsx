"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import {
  createEnrollment,
  createPlan,
  recordManualPayment,
  type ActionState,
} from "./actions";

function Result({ state }: { state: ActionState }) {
  const t = useTranslations("supervisor");
  const tc = useTranslations("common");
  if (!state) return null;
  if (state.ok) return <p className="text-sm text-teal-700">{tc("saved")}</p>;
  if (state.error === "conflict") return <p className="text-sm text-red-700">{t("conflict")}</p>;
  return <p className="text-sm text-red-700">{tc("error")}</p>;
}

export function PlanForm() {
  const t = useTranslations("supervisor");
  const [state, action, pending] = useActionState(createPlan, null);
  return (
    <form action={action} className="card grid gap-3 md:grid-cols-3">
      <h2 className="font-bold md:col-span-3">{t("newPlan")}</h2>
      <div><label className="label">{t("slug")}</label><input className="input" name="slug" required dir="ltr" /></div>
      <div><label className="label">{t("nameAr")}</label><input className="input" name="nameAr" required /></div>
      <div><label className="label">{t("nameEn")}</label><input className="input" name="nameEn" required dir="ltr" /></div>
      <div><label className="label">{t("sessionsWeek")}</label><input className="input" name="sessionsPerWeek" type="number" min={1} max={14} required /></div>
      <div><label className="label">{t("minutes")}</label><input className="input" name="sessionMinutes" type="number" min={10} max={180} required /></div>
      <div><label className="label">{t("price")}</label><input className="input" name="price" type="number" min={0} step="0.01" required /></div>
      <div className="flex items-center gap-3 md:col-span-3">
        <button className="btn" disabled={pending}>{t("create")}</button>
        <Result state={state} />
      </div>
    </form>
  );
}

type Person = { id: string; full_name: string };

export function EnrollmentForm({ students, teachers }: { students: Person[]; teachers: Person[] }) {
  const t = useTranslations("supervisor");
  const days = useTranslations().raw("weekdays") as string[];
  const [state, action, pending] = useActionState(createEnrollment, null);
  const rows = [0, 1, 2, 3, 4];

  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-bold">{t("newEnrollment")}</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label className="label">{t("student")}</label>
          <select className="input" name="studentId" required>
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name || s.id}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{t("teacher")}</label>
          <select className="input" name="teacherId" required>
            {teachers.map((s) => <option key={s.id} value={s.id}>{s.full_name || s.id}</option>)}
          </select>
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="label">{t("slots")}</legend>
        {rows.map((i) => (
          <div key={i} className="grid grid-cols-3 gap-2">
            <select className="input" name="weekday" aria-label={t("weekday")} defaultValue={String(i)}>
              {days.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
            </select>
            <input className="input" name="time" type="time" aria-label={t("time")} required={i === 0} />
            <input className="input" name="duration" type="number" min={10} max={180} defaultValue={30} aria-label={t("duration")} />
          </div>
        ))}
      </fieldset>
      <div className="flex items-center gap-3">
        <button className="btn" disabled={pending}>{t("create")}</button>
        <Result state={state} />
      </div>
    </form>
  );
}

export function ManualPaymentForm({
  subscriptions,
}: {
  subscriptions: { id: string; label: string; price: number }[];
}) {
  const t = useTranslations("supervisor");
  const [state, action, pending] = useActionState(recordManualPayment, null);
  return (
    <form action={action} className="card grid gap-3 md:grid-cols-3">
      <h2 className="font-bold md:col-span-3">{t("recordPayment")}</h2>
      <div className="md:col-span-2">
        <label className="label">{t("subscription")}</label>
        <select className="input" name="subscriptionId" required>
          {subscriptions.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>
      <div>
        <label className="label">{t("amount")}</label>
        <input className="input" name="amount" type="number" min={1} step="0.01" required />
      </div>
      <div className="flex items-center gap-3 md:col-span-3">
        <button className="btn" disabled={pending}>{t("create")}</button>
        <Result state={state} />
      </div>
    </form>
  );
}
