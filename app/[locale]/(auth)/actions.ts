"use server";

import { getLocale } from "next-intl/server";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { homeFor, type Role } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: "invalid" | "weakPassword" | "error"; info?: "checkEmail" } | null;

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: "invalid" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  const locale = await getLocale();
  redirect({ href: homeFor((profile?.role ?? "student") as Role), locale });
  return null;
}

const signupSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.email(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(8),
});

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const weak = parsed.error.issues.some((i) => i.path[0] === "password");
    return { error: weak ? "weakPassword" : "invalid" };
  }

  const locale = await getLocale();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    // The database trigger always creates a *student* profile, whatever is sent here.
    options: {
      data: {
        full_name: parsed.data.fullName,
        phone_whatsapp: parsed.data.phone || null,
        locale,
      },
    },
  });
  if (error) return { error: "error" };

  // With email confirmation on, there is no session yet.
  if (!data.session) return { info: "checkEmail" };

  redirect({ href: "/student", locale });
  return null;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const locale = await getLocale();
  redirect({ href: "/", locale });
}
