import "server-only";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "student" | "teacher" | "supervisor";

export type CurrentUser = {
  id: string;
  email: string | null;
  role: Role;
  fullName: string;
  timezone: string;
};

/** Data Access Layer: the one place that reads the session. Returns null for visitors. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, timezone")
    .eq("id", user.id)
    .single();
  if (!profile) return null;

  return {
    id: user.id,
    email: user.email ?? null,
    role: profile.role as Role,
    fullName: profile.full_name,
    timezone: profile.timezone,
  };
}

export const homeFor = (role: Role) => `/${role}`;

/** Redirects to login (no session) or to the user's own dashboard (wrong role). */
export async function requireRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  const locale = await getLocale();
  if (!user) {
    redirect({ href: "/login", locale });
    throw new Error("unreachable");
  }
  if (!roles.includes(user.role)) {
    redirect({ href: homeFor(user.role), locale });
    throw new Error("unreachable");
  }
  return user;
}
