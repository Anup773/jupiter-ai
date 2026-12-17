"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";
import { safeNext } from "@/lib/safe-next";

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function back(path: string, params: Record<string, string>): never {
  redirect(`${path}?${new URLSearchParams(params).toString()}`);
}

export async function login(formData: FormData) {
  const email = text(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  if (!email || !password) back("/login", { error: "Enter your email and password.", next });

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) back("/login", { error: error.message, next });
  redirect(next);
}

export async function register(formData: FormData) {
  const fullName = text(formData, "full_name");
  const email = text(formData, "email").toLowerCase();
  const phone = text(formData, "phone");
  const password = String(formData.get("password") ?? "");
  const accountType = text(formData, "account_type") === "consultancy_staff" ? "consultancy_staff" : "independent_student";
  const next = safeNext(formData.get("next"), "/dashboard");

  if (!fullName || !email) back("/register", { error: "Name and email are required.", next });
  if (password.length < 8) back("/register", { error: "Password must be at least 8 characters.", next });

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone, account_type: accountType },
      emailRedirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) back("/register", { error: error.message, next });

  if (data.session) redirect(next); // email confirmation is switched off in Supabase
  back("/login", { message: "Account created. Check your email and click the confirmation link, then sign in.", next });
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}