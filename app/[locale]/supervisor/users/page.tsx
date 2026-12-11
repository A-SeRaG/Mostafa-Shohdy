import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { changeRole } from "../actions";
import { supervisorNav } from "../nav";

const ROLES = ["student", "teacher", "supervisor"] as const;

export default async function UsersPage({ params }: PageProps<"/[locale]/supervisor/users">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("supervisor");
  const tc = await getTranslations("common");

  return (
    <DashboardShell title={t("users")} nav={await supervisorNav()}>
      <Suspense fallback={<p className="text-muted">{tc("loading")}</p>}>
        <UsersTable />
      </Suspense>
    </DashboardShell>
  );
}

async function UsersTable() {
  const me = await requireRole("supervisor");
  const t = await getTranslations("supervisor");
  const tr = await getTranslations("roles");
  const tc = await getTranslations("common");
  const db = await createClient();
  const { data: users } = await db
    .from("profiles")
    .select("id, full_name, role, phone_whatsapp")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <section className="card">
      <table className="table">
        <thead>
          <tr>
            <th>{t("name")}</th>
            <th>{t("role")}</th>
            <th>{t("changeRole")}</th>
          </tr>
        </thead>
        <tbody>
          {(users ?? []).map((u) => (
            <tr key={u.id}>
              <td>
                {u.full_name || "—"}
                {u.phone_whatsapp && (
                  <span className="ms-2 text-xs text-muted" dir="ltr">{u.phone_whatsapp}</span>
                )}
              </td>
              <td>{tr(u.role)}</td>
              <td>
                {u.id !== me.id && (
                  <form action={changeRole} className="flex gap-2">
                    <input type="hidden" name="userId" value={u.id} />
                    <select name="role" defaultValue={u.role} className="input w-auto py-1">
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{tr(r)}</option>
                      ))}
                    </select>
                    <button className="btn-ghost">{tc("save")}</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
