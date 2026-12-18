import type { APIRoute } from 'astro';
import Anthropic from '@anthropic-ai/sdk';
import { getSecret } from 'astro:env/server';
import { createAdminClient, getUserFromRequest } from '../../lib/supabase-server';
import { getRecipes } from '../../lib/recipes';

export const prerender = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const RECIPE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    description: { type: 'string', description: 'One sentence, in the voice of a home baker/cook journaling the recipe.' },
    category: { type: 'string', enum: ['cooking', 'baking'] },
    type: { type: 'string', description: 'Free-form recipe type, e.g. muffins, cookies, soup.' },
    flavor: { type: 'array', items: { type: 'string' } },
    difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
    prepMinutes: { type: 'integer' },
    cookMinutes: { type: 'integer' },
    servings: { type: 'string' },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: { item: { type: 'string' }, amount: { type: 'string' } },
        required: ['item', 'amount'],
        additionalProperties: false,
      },
    },
    method: { type: 'array', items: { type: 'string' }, description: 'Ordered method steps.' },
  },
  required: ['title', 'description', 'category', 'type', 'flavor', 'difficulty', 'prepMinutes', 'cookMinutes', 'servings', 'ingredients', 'method'],
  additionalProperties: false,
} as const;

export const POST: APIRoute = async ({ request }) => {
  const user = await getUserFromRequest(request);
  if (!user) return json({ error: 'Please sign in first.' }, 401);

  const apiKey = getSecret('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'The recipe generator is not set up yet.' }, 503);

  const admin = createAdminClient();

  // Build a taste profile from this user's highly-rated recipes (overall >= 4).
  const { data: ratings } = await admin.from('ratings').select('recipe_id, overall').eq('user_id', user.id).gte('overall', 4);
  if (!ratings || ratings.length === 0) {
    return json({ error: 'Rate a few recipes first so I know what you like.' }, 400);
  }

  const recipes = await getRecipes();
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const liked = ratings.map((r) => byId.get(r.recipe_id)).filter((r): r is NonNullable<typeof r> => Boolean(r));
  if (liked.length === 0) return json({ error: 'Could not find your rated recipes.' }, 400);

  const flavorCounts = new Map<string, number>();
  const typeCounts = new Map<string, number>();
  for (const r of liked) {
    for (const f of r.data.flavor) flavorCounts.set(f, (flavorCounts.get(f) ?? 0) + 1);
    typeCounts.set(r.data.type, (typeCounts.get(r.data.type) ?? 0) + 1);
  }
  const topFlavors = [...flavorCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f]) => f);
  const topTypes = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);

  const system = `You invent a brand-new, home-kitchen-friendly recipe idea for a personal cooking and baking journal.
The recipe should feel like a natural addition to this person's own cookbook, not a generic internet recipe.
Keep it realistic: ordinary pantry ingredients, clear method steps, no exotic equipment.`;

  const prompt = `This person tends to enjoy these flavors: ${topFlavors.join(', ') || 'no strong pattern yet'}.
They tend to rate these kinds of recipes highly: ${topTypes.join(', ')}.
Recipes already in their journal (don't repeat these exactly): ${liked.map((r) => r.data.title).join(', ')}.

Invent one new recipe that fits their taste but isn't already in that list.`;

  try {
    const client = new Anthropic({ apiKey });
    const response = await client.beta.messages.create({
      model: 'claude-opus-5',
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: RECIPE_SCHEMA } },
      system,
      messages: [{ role: 'user', content: prompt }],
    });

    if (response.stop_reason === 'refusal') {
      return json({ error: "Couldn't come up with one this time — try again in a bit." }, 503);
    }
    const text = response.content.find((b) => b.type === 'text');
    if (!text || text.type !== 'text') throw new Error('No text in response');
    const drafted = JSON.parse(text.text);

    const { error } = await admin.from('generated_recipes').insert({
      user_id: user.id,
      title: drafted.title,
      description: drafted.description,
      recipe: drafted,
      status: 'pending',
    });
    if (error) throw error;

    return json({ message: `Drafted "${drafted.title}" for you — it'll show up here once it's been reviewed.` });
  } catch (err) {
    console.error('recommendations failed', err);
    return json({ error: 'Something went wrong drafting a recipe. Please try again.' }, 500);
  }
};
