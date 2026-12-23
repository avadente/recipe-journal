import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Each recipe lives in its own folder: src/content/recipes/<slug>/index.md
// Put the recipe's photos in that same folder.
const recipes = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/recipes', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      category: z.enum(['cooking', 'baking']),
      // Free-form recipe type for filtering, e.g. "muffins", "cookies", "cake", "soup".
      type: z.string(),
      // Free-form flavor tags for filtering, e.g. ["chocolate"], ["pumpkin", "cinnamon"].
      flavor: z.array(z.string()).default([]),
      season: z.array(z.enum(['winter', 'spring', 'summer', 'fall'])).default([]),
      difficulty: z.enum(['easy', 'medium', 'hard']),
      prepMinutes: z.number().int().nonnegative(),
      cookMinutes: z.number().int().nonnegative(),
      servings: z.string(),
      cuisine: z.string().optional(),
      diet: z.array(z.enum(['vegetarian', 'vegan', 'gluten-free', 'dairy-free', 'nut-free'])).default([]),
      tags: z.array(z.string()).default([]),
      // `item` is the plain ingredient name used for search and "what can I make?" matching.
      ingredients: z.array(
        z.object({
          item: z.string(),
          amount: z.string().optional(),
          optional: z.boolean().default(false),
          // Optional sub-heading to split ingredients into sections on the recipe page, e.g. "Dough" vs "Rolling Sugar".
          group: z.string().optional(),
          // Optional link, e.g. pointing an ingredient at another recipe on the site.
          link: z.string().optional(),
          // A tip shown alongside the ingredients (e.g. "add more to taste") rather
          // than something to actually buy or check off — excluded from the
          // shopping list, the JSON-LD ingredient list, and the Ask assistant's
          // recipe summary.
          note: z.boolean().default(false),
        }),
      ),
      photo: image().optional(),
      photoAlt: z.string().optional(),
      // Optional — per-serving. Left unset until real nutritional analysis is
      // done for a recipe; never estimated/guessed, since that's the kind of
      // thing that needs to actually be accurate.
      nutrition: z
        .object({
          calories: z.number().nonnegative().optional(),
          proteinGrams: z.number().nonnegative().optional(),
          carbsGrams: z.number().nonnegative().optional(),
          fatGrams: z.number().nonnegative().optional(),
        })
        .optional(),
      draft: z.boolean().default(false),
    }),
});

// Journal posts: src/content/journal/<slug>.md (or <slug>/index.md if the post has photos)
const journal = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/journal' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { recipes, journal };
