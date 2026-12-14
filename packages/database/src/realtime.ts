import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

export function subscribeToProductChanges(
  client: SupabaseClient,
  onChange: () => void,
  districtId?: string
): RealtimeChannel {
  const filter = districtId ? `district_id=eq.${districtId}` : undefined;
  return client
    .channel(`products-realtime-${districtId ?? 'all'}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'products', filter },
      () => onChange()
    )
    .subscribe();
}

export function subscribeToOrderUpdates(
  client: SupabaseClient,
  userId: string,
  role: 'buyer' | 'farmer',
  onChange: () => void
): RealtimeChannel {
  const table = role === 'farmer' ? 'farmer_orders' : 'orders';
  const column = role === 'farmer' ? 'farmer_id' : 'buyer_id';
  return client
    .channel(`orders-realtime-${role}-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table, filter: `${column}=eq.${userId}` },
      () => onChange()
    )
    .subscribe();
}

export function subscribeToConversationMessages(
  client: SupabaseClient,
  conversationId: string,
  onNewMessage: (payload: Record<string, unknown>) => void
): RealtimeChannel {
  return client
    .channel(`conversation-${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => onNewMessage(payload.new as Record<string, unknown>)
    )
    .subscribe();
}

export function subscribeToNotifications(
  client: SupabaseClient,
  userId: string,
  onNotification: (payload: Record<string, unknown>) => void
): RealtimeChannel {
  return client
    .channel(`notifications-${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => onNotification(payload.new as Record<string, unknown>)
    )
    .subscribe();
}
