import type { SupabaseClient } from "@supabase/supabase-js";

export type Scope = "none" | "assigned" | "all";

// Must match public.permission_catalog in the database.
export const PERMISSIONS = {
  "students.create": "Add new students",
  "students.view": "View student records",
  "students.edit": "Edit student details",
  "students.assign": "Assign students to counselors",
  "universities.upload": "Upload and import university Excel/CSV data",
  "university_notes.manage": "Add counselor notes on universities",
  "priority.manage": "Manage partner universities and their reference details",
  "agents.manage": "Manage agents and university contacts",
  "members.view_all": "View all counselors / employees",
  "members.manage": "Invite and manage employees",
  "reports.view": "View reports and performance",
  "billing.manage": "Change subscription and billing",
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;
export type PermissionMap = Record<PermissionKey, Scope>;

// Asks the database (the single source of truth) what the signed-in user may do in an organization.
export async function loadPermissions(supabase: SupabaseClient, orgId: string): Promise<PermissionMap> {
  const keys = Object.keys(PERMISSIONS) as PermissionKey[];
  const results = await Promise.all(
    keys.map(async (permission) => {
      const { data } = await supabase.rpc("permission_scope_for", { p_org: orgId, p_permission: permission });
      return [permission, (data as Scope | null) ?? "none"] as const;
    })
  );
  return Object.fromEntries(results) as PermissionMap;
}