import { createClient, type SupabaseClient, type SupabaseClientOptions } from '@supabase/supabase-js';

export function createRythuSupabaseClient(
  url: string,
  publishableKey: string,
  options?: SupabaseClientOptions<'public'>
): SupabaseClient {
  if (!url || !publishableKey) {
    throw new Error(
      'Supabase URL and Publishable Key are required. Configure NEXT_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_URL and the publishable key.'
    );
  }
  return createClient(url, publishableKey, options);
}

export * from './queries';
export * from './realtime';
export * from './storage';
