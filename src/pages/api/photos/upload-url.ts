import type { APIRoute } from 'astro';
import { createAdminClient, getUserFromRequest } from '../../../lib/supabase-server';

export const prerender = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const EXT_FOR_TYPE: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export const POST: APIRoute = async ({ request }) => {
  const user = await getUserFromRequest(request);
  if (!user) return json({ error: 'Sign in to share a photo.' }, 401);

  const body = await request.json().catch(() => null);
  const recipeId = typeof body?.recipeId === 'string' ? body.recipeId : null;
  const contentType = typeof body?.contentType === 'string' ? body.contentType : null;
  const ext = contentType ? EXT_FOR_TYPE[contentType] : null;
  if (!recipeId || !ext) return json({ error: 'Invalid request.' }, 400);

  const path = `${recipeId}/${user.id}-${Date.now()}.${ext}`;
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from('recipe-photos').createSignedUploadUrl(path);
  if (error) return json({ error: error.message }, 500);
  return json({ path: data.path, token: data.token });
};
