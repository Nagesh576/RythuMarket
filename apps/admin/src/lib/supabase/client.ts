import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export const isAdminSupabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

export function getAdminSupabase(): SupabaseClient | null {
  if (!isAdminSupabaseConfigured) return null;
  if (!client) {
    client = createBrowserClient(url, key);
  }
  return client;
}
