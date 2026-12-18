import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Browser client: respects RLS, used for sign-in/out and anon-readable data. Safe to import from client `<script>` blocks. */
export function createBrowserClient(): SupabaseClient {
  return createClient(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY);
}
