import type { SupabaseClient } from '@supabase/supabase-js';

export async function logAdminAction(
  supabase: SupabaseClient,
  params: {
    actorId: string;
    action: string;
    entityType: string;
    entityId?: string | null;
    previousValue?: Record<string, unknown> | null;
    updatedValue?: Record<string, unknown> | null;
    reason?: string | null;
    metadata?: Record<string, unknown>;
  }
) {
  await supabase.from('audit_logs').insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    previous_value: params.previousValue ?? null,
    updated_value: params.updatedValue ?? null,
    reason: params.reason ?? null,
    metadata: params.metadata ?? {},
  });
}
