import { getCollection, type CollectionEntry } from 'astro:content';

export type Recipe = CollectionEntry<'recipes'>;

export async function getRecipes(): Promise<Recipe[]> {
  const all = await getCollection('recipes', ({ data }) => !data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export async function getJournal() {
  const all = await getCollection('journal', ({ data }) => !data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function totalMinutes(r: Recipe) {
  return r.data.prepMinutes + r.data.cookMinutes;
}

export function formatMinutes(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export function formatDate(d: Date) {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

/** ISO 8601 duration, e.g. 90 -> "PT1H30M". Returns undefined for 0 (an empty "PT" isn't valid). */
export function isoDuration(minutes: number): string | undefined {
  if (!minutes) return undefined;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}`;
}

/**
 * Pulls the numbered steps out of the "## Method" section of a recipe's markdown body,
 * for recipeInstructions in the JSON-LD. Every recipe in the collection follows this
 * heading + numbered-list convention, so this reads real content rather than guessing.
 */
export function methodSteps(body: string): string[] {
  const start = body.indexOf('## Method');
  if (start === -1) return [];
  const after = body.slice(start + '## Method'.length);
  const nextHeading = after.indexOf('\n## ');
  const section = nextHeading === -1 ? after : after.slice(0, nextHeading);
  return [...section.matchAll(/^\d+\.\s+(.+)$/gm)].map((m) => m[1].trim());
}

/**
 * Related-recipe scoring shared by the recipe detail page and the profile
 * recommendation engine: type match weighted highest, then shared flavor, then shared diet.
 */
export function relatedScore(a: Recipe, b: Recipe): number {
  const typeMatch = a.data.type === b.data.type ? 3 : 0;
  const flavorMatch = a.data.flavor.filter((f) => b.data.flavor.includes(f)).length * 2;
  const dietMatch = a.data.diet.filter((d) => b.data.diet.includes(d)).length;
  return typeMatch + flavorMatch + dietMatch;
}

/**
 * Plain-text description of every recipe, given to Claude so it can answer visitor questions.
 * Sorted by id so the text is identical between requests (keeps the prompt cache warm).
 */
export function recipeIndexText(recipes: Recipe[]) {
  return [...recipes]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((r) => {
      const d = r.data;
      const ingredients = d.ingredients
        .filter((i) => !i.note)
        .map((i) => `${i.amount ? i.amount + ' ' : ''}${i.item}${i.optional ? ' (optional)' : ''}`)
        .join('; ');
      return [
        `<recipe id="${r.id}">`,
        `Title: ${d.title}`,
        `Summary: ${d.description}`,
        `Category: ${d.category} | Type: ${d.type} | Difficulty: ${d.difficulty} | Total time: ${totalMinutes(r)} min | Serves: ${d.servings}`,
        d.cuisine ? `Cuisine: ${d.cuisine}` : '',
        d.flavor.length ? `Flavor: ${d.flavor.join(', ')}` : '',
        d.season.length ? `Season: ${d.season.join(', ')}` : '',
        d.diet.length ? `Diet: ${d.diet.join(', ')}` : '',
        d.tags.length ? `Tags: ${d.tags.join(', ')}` : '',
        `Ingredients: ${ingredients}`,
        `Notes and method:\n${r.body ?? ''}`,
        `</recipe>`,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');
}
