import type { APIRoute } from 'astro';
import { createAdminClient } from '../../lib/supabase-server';

export const prerender = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

// Resolves a username to its email (profiles table, service-role only — never
// publicly queryable) and signs in with it, so the browser never needs to
// know the email itself. Deliberately returns the same generic error for
// "no such username" and "wrong password", so this can't be used to probe
// which usernames exist.
export const POST: APIRoute = async ({ request }) => {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!username || !password) return json({ error: 'Enter a username and password.' }, 400);

  const admin = createAdminClient();
  const { data: profile } = await admin.from('profiles').select('user_id').eq('username_lower', username).maybeSingle();
  if (!profile) return json({ error: 'Invalid login credentials' }, 400);

  const { data: userData, error: userError } = await admin.auth.admin.getUserById(profile.user_id);
  if (userError || !userData?.user?.email) return json({ error: 'Invalid login credentials' }, 400);

  const { data, error } = await admin.auth.signInWithPassword({ email: userData.user.email, password });
  if (error || !data.session) return json({ error: 'Invalid login credentials' }, 400);

  return json({ session: data.session });
};
