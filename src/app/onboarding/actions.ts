"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createOrganization(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const country = String(formData.get("country") ?? "NP").trim() || "NP";
  if (name.length < 2) redirect(`/onboarding?error=${encodeURIComponent("Enter your consultancy name (at least 2 characters).")}`);

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_organization", { p_name: name, p_country: country });
  if (error) redirect(`/onboarding?error=${encodeURIComponent(error.message)}`);
  redirect("/dashboard");
}