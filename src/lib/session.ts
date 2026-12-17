import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Membership = {
  id: string;
  role: "owner" | "manager" | "counselor";
  designation: string | null;
  organization: { id: string; name: string; use_master_database: boolean };
};

export type SessionContext = {
  user: { id: string; email: string | null };
  profile: { full_name: string | null; email: string | null; account_type: "independent_student" | "consultancy_staff" } | null;
  membership: Membership | null; // the active organization (first active membership for now)
  isPlatformAdmin: boolean; // may manage the master university list
};

// One lookup per request, shared by layouts and pages.
export const getContext = cache(async (): Promise<SessionContext> => {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, account_type")
    .eq("id", user.id)
    .maybeSingle();

  const { data: rows } = await supabase
    .from("organization_members")
    .select("id, role, designation, organization:organizations(id, name, use_master_database)")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1);

  const { data: adminFlag } = await supabase.rpc("is_platform_admin");

  const first = (rows ?? [])[0] as unknown as
    | (Omit<Membership, "organization"> & { organization: Membership["organization"] | Membership["organization"][] })
    | undefined;
  const org = first ? (Array.isArray(first.organization) ? first.organization[0] : first.organization) : undefined;

  return {
    user: { id: user.id, email: user.email ?? null },
    profile: (profile as SessionContext["profile"]) ?? null,
    membership: first && org ? { id: first.id, role: first.role, designation: first.designation, organization: org } : null,
    isPlatformAdmin: adminFlag === true,
  };
});