import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { createAdminClient, getUserFromRequest } from '../../../lib/supabase-server';

export const prerender = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

async function requireAdmin(request: Request) {
  const user = await getUserFromRequest(request);
  const adminEmail = getSecret('ADMIN_EMAIL');
  if (!user || !adminEmail || user.email?.toLowerCase() !== adminEmail.toLowerCase()) return null;
  return user;
}

export const GET: APIRoute = async ({ request }) => {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: 'Not authorized.' }, 403);

  const db = createAdminClient();
  const { data, error } = await db.from('recipe_photos').select('*').eq('status', 'pending').order('created_at', { ascending: true });
  if (error) return json({ error: error.message }, 500);
  const pending = (data ?? []).map((row) => ({
    ...row,
    url: db.storage.from('recipe-photos').getPublicUrl(row.storage_path).data.publicUrl,
  }));
  return json({ pending });
};

export const POST: APIRoute = async ({ request }) => {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: 'Not authorized.' }, 403);

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === 'string' ? body.id : null;
  const decision = body?.decision === 'approve' ? 'approved' : body?.decision === 'reject' ? 'rejected' : null;
  if (!id || !decision) return json({ error: 'Invalid request.' }, 400);

  const db = createAdminClient();
  const { error } = await db.from('recipe_photos').update({ status: decision, reviewed_at: new Date().toISOString() }).eq('id', id);
  if (error) return json({ error: error.message }, 500);
  return json({ ok: true });
};
