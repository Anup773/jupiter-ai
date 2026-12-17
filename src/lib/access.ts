import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { loadPermissions, type PermissionKey, type PermissionMap } from "@/lib/permissions";
import type { SessionContext } from "@/lib/session";

// One permission lookup per organization per request, shared by layouts and pages.
const permissionsForOrg = cache(async (orgId: string): Promise<PermissionMap> => {
  const supabase = await createClient();
  return loadPermissions(supabase, orgId);
});

export async function getAccess(ctx: SessionContext) {
  const perms = ctx.membership ? await permissionsForOrg(ctx.membership.organization.id) : null;
  const has = (key: PermissionKey) => perms?.[key] === "all";
  const admin = ctx.isPlatformAdmin;
  return {
    perms,
    canImport: admin || has("universities.upload"),
    canFlyers: admin || has("universities.upload") || has("priority.manage") || has("university_notes.manage"),
    canReview: admin || has("universities.upload") || has("priority.manage"),
    canCreateStudents: has("students.create"),
    canSeeTeam: has("members.view_all") || has("members.manage"),
  };
}