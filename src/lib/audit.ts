import type { SupabaseClient } from "@supabase/supabase-js";

export async function writeAudit(
  supabase: SupabaseClient,
  entry: { orgId: string; actorId: string; action: string; entityType?: string; entityId?: string; metadata?: Record<string, unknown> }
) {
  await supabase.from("audit_logs").insert({
    organization_id: entry.orgId,
    actor_id: entry.actorId,
    action: entry.action,
    entity_type: entry.entityType ?? null,
    entity_id: entry.entityId ?? null,
    metadata: entry.metadata ?? {},
  });
}