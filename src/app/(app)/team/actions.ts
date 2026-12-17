"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/session";
import { writeAudit } from "@/lib/audit";

function back(params: Record<string, string>): never {
  redirect(`/team?${new URLSearchParams(params).toString()}`);
}

export async function inviteMember(formData: FormData) {
  const ctx = await getContext();
  if (!ctx.membership) redirect("/dashboard");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "counselor");
  const designation = String(formData.get("designation") ?? "").trim() || null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) back({ error: "Enter a valid email address." });
  if (role !== "manager" && role !== "counselor") back({ error: "Choose a role." });

  const supabase = await createClient();
  const orgId = ctx.membership.organization.id;
  const { data, error } = await supabase
    .from("organization_invitations")
    .insert({ organization_id: orgId, email, role, designation, invited_by: ctx.user.id })
    .select("id")
    .single();
  if (error) back({ error: "You are not allowed to invite employees, or the invitation could not be created." });

  await writeAudit(supabase, { orgId, actorId: ctx.user.id, action: "invitation.created", entityType: "invitation", entityId: data.id, metadata: { email, role } });
  back({ message: `Invitation created for ${email}. Copy the link below and send it to them.` });
}

export async function revokeInvitation(formData: FormData) {
  const ctx = await getContext();
  if (!ctx.membership) redirect("/dashboard");
  const id = String(formData.get("id") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.from("organization_invitations").delete().eq("id", id);
  if (error) back({ error: "Could not revoke that invitation." });
  await writeAudit(supabase, { orgId: ctx.membership.organization.id, actorId: ctx.user.id, action: "invitation.revoked", entityType: "invitation", entityId: id });
  back({ message: "Invitation revoked." });
}