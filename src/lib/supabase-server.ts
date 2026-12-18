import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSecret } from 'astro:env/server';

/**
 * Server-side admin client: uses the service-role key, which bypasses RLS.
 * Only ever import this from API routes (`prerender = false`) — never from a
 * client `<script>` block, and never send the service-role key to the browser.
 */
export function createAdminClient(): SupabaseClient {
  const url = getSecret('SUPABASE_URL');
  const serviceRoleKey = getSecret('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceRoleKey) throw new Error('Supabase admin credentials are not configured.');
  return createClient(url, serviceRoleKey, { auth: { persistSession: false } });
}

/** Reads the current user from a bearer token (sent by the browser client). */
export async function getUserFromRequest(request: Request) {
  const auth = request.headers.get('authorization');
  const token = auth?.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return null;
  const admin = createAdminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}
