import type { APIRoute } from 'astro';
import { createAdminClient, getUserFromRequest } from '../../../lib/supabase-server';

export const prerender = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

export const POST: APIRoute = async ({ request }) => {
  const user = await getUserFromRequest(request);
  if (!user) return json({ error: 'Sign in to share a photo.' }, 401);

  const body = await request.json().catch(() => null);
  const recipeId = typeof body?.recipeId === 'string' ? body.recipeId : null;
  const storagePath = typeof body?.storagePath === 'string' ? body.storagePath : null;
  if (!recipeId || !storagePath) return json({ error: 'Invalid request.' }, 400);

  const admin = createAdminClient();
  const { error } = await admin
    .from('recipe_photos')
    .insert({ user_id: user.id, recipe_id: recipeId, storage_path: storagePath, status: 'pending' });
  if (error) return json({ error: error.message }, 500);
  return json({ ok: true });
};
