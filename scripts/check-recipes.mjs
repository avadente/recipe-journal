#!/usr/bin/env node
// Lints recipe frontmatter for the kinds of mistakes the Zod schema doesn't
// catch — stray punctuation patterns, missing photo alt text, near-duplicate
// `type` values, etc. Run with `npm run check-recipes`.

import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const RECIPES_DIR = path.join(import.meta.dirname, '..', 'src', 'content', 'recipes');
const CATEGORIES = new Set(['cooking', 'baking']);
const DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const SEASONS = new Set(['winter', 'spring', 'summer', 'fall']);
const DIETS = new Set(['vegetarian', 'vegan', 'gluten-free', 'dairy-free', 'nut-free']);

let errors = 0;
let warnings = 0;

function fail(slug, msg) {
  console.error(`✗ ${slug}: ${msg}`);
  errors++;
}
function warn(slug, msg) {
  console.warn(`! ${slug}: ${msg}`);
  warnings++;
}

const typesSeen = new Map(); // normalized -> [original, slug]
const slugs = fs.readdirSync(RECIPES_DIR).filter((f) => fs.statSync(path.join(RECIPES_DIR, f)).isDirectory());

for (const slug of slugs) {
  const file = path.join(RECIPES_DIR, slug, 'index.md');
  if (!fs.existsSync(file)) {
    fail(slug, 'missing index.md');
    continue;
  }
  const raw = fs.readFileSync(file, 'utf8');
  const match = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!match) {
    fail(slug, 'no frontmatter block found');
    continue;
  }

  let data;
  try {
    data = parse(match[1]);
  } catch (e) {
    fail(slug, `frontmatter does not parse as YAML: ${e.message}`);
    continue;
  }

  for (const field of ['title', 'description', 'date', 'category', 'type', 'difficulty', 'prepMinutes', 'cookMinutes', 'servings', 'ingredients']) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      fail(slug, `missing required field "${field}"`);
    }
  }

  if (data.category && !CATEGORIES.has(data.category)) fail(slug, `category "${data.category}" is not one of cooking/baking`);
  if (data.difficulty && !DIFFICULTIES.has(data.difficulty)) fail(slug, `difficulty "${data.difficulty}" is not one of easy/medium/hard`);
  for (const s of data.season ?? []) if (!SEASONS.has(s)) fail(slug, `season "${s}" is not a valid season`);
  for (const d of data.diet ?? []) if (!DIETS.has(d)) fail(slug, `diet "${d}" is not a recognized diet tag`);

  if (typeof data.type === 'string') {
    const normalized = data.type.trim().toLowerCase();
    if (data.type !== normalized) warn(slug, `type "${data.type}" has stray whitespace or casing — consider "${normalized}"`);
    const existing = typesSeen.get(normalized);
    if (existing && existing[0] !== data.type) {
      warn(slug, `type "${data.type}" looks like a near-duplicate of "${existing[0]}" (used by ${existing[1]}) — consider using one spelling consistently`);
    }
    typesSeen.set(normalized, [data.type, slug]);
  }

  if (Array.isArray(data.ingredients)) {
    for (const [i, ing] of data.ingredients.entries()) {
      if (!ing.item) fail(slug, `ingredient #${i + 1} has no "item"`);
      if (typeof ing.amount === 'string' && /,\s*$/.test(ing.amount.trim())) {
        warn(slug, `ingredient "${ing.item}" amount "${ing.amount}" ends with a stray trailing comma`);
      }
      if (typeof ing.amount === 'string' && /\bfor the\b/i.test(ing.amount) && ing.group) {
        warn(slug, `ingredient "${ing.item}" amount still says "${ing.amount}" even though it's already under group "${ing.group}" — the phrase is likely redundant now`);
      }
    }
  } else {
    fail(slug, 'ingredients is not an array');
  }

  if (data.photo && !data.photoAlt) warn(slug, 'has a photo but no photoAlt (accessibility text)');
  if (data.photoAlt && !data.photo) warn(slug, 'has photoAlt but no photo');
  if (data.photo) {
    const photoFile = path.join(RECIPES_DIR, slug, String(data.photo).replace(/^\.\//, ''));
    if (!fs.existsSync(photoFile)) fail(slug, `photo field points to "${data.photo}" but that file does not exist`);
  }
}

console.log(`\nChecked ${slugs.length} recipes: ${errors} error(s), ${warnings} warning(s).`);
if (errors > 0) process.exit(1);
