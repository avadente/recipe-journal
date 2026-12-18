#!/usr/bin/env node
// Scaffolds a new recipe folder with frontmatter in the shape the schema
// expects, so you start from a valid file instead of copy-pasting an old one
// and forgetting to update a field. Run with `npm run new-recipe`.

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

const RECIPES_DIR = path.join(import.meta.dirname, '..', 'src', 'content', 'recipes');

// Interactive terminals get the normal prompt-as-you-go experience. Piped
// input (e.g. `npm run new-recipe < answers.txt`, or scripted testing) reads
// every line up front instead — some Node versions don't reliably deliver a
// second `question()` call's answer when stdin is a non-TTY pipe.
const isTTY = process.stdin.isTTY;
const rl = isTTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
const pipedLines = isTTY ? null : fs.readFileSync(0, 'utf8').split('\n');
let pipedIndex = 0;

const ask = async (q, fallback = '') => {
  const prompt = fallback ? `${q} [${fallback}]: ` : `${q}: `;
  let answer;
  if (isTTY) {
    answer = (await rl.question(prompt)).trim();
  } else {
    process.stdout.write(prompt);
    answer = (pipedLines[pipedIndex++] ?? '').trim();
    process.stdout.write(`${answer}\n`);
  }
  return answer || fallback;
};
const list = (s) => s.split(',').map((v) => v.trim()).filter(Boolean);
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const title = await ask('Title');
if (!title) {
  console.error('A title is required.');
  process.exit(1);
}
const slug = slugify(await ask('Slug', slugify(title)));
const dir = path.join(RECIPES_DIR, slug);
if (fs.existsSync(dir)) {
  console.error(`src/content/recipes/${slug}/ already exists.`);
  process.exit(1);
}

const description = await ask('One-line description');
const category = await ask('Category (cooking/baking)', 'baking');
const type = await ask('Type (e.g. muffins, soup, cake)');
const difficulty = await ask('Difficulty (easy/medium/hard)', 'easy');
const prepMinutes = Number(await ask('Prep minutes', '15')) || 0;
const cookMinutes = Number(await ask('Cook minutes', '20')) || 0;
const servings = await ask('Servings (e.g. "12 muffins")', '1 batch');
const cuisine = await ask('Cuisine (optional)');
const flavor = list(await ask('Flavor tags, comma-separated (optional)'));
const season = list(await ask('Season(s), comma-separated (optional): winter/spring/summer/fall'));
const diet = list(await ask('Diet tags, comma-separated (optional): vegetarian/vegan/gluten-free/dairy-free/nut-free'));
const tags = list(await ask('Free-form tags, comma-separated (optional)'));
rl?.close();

const today = new Date().toISOString().slice(0, 10);
const yamlList = (arr) => (arr.length ? `[${arr.join(', ')}]` : '[]');

const frontmatter = `---
title: ${title}
description: ${description || 'TODO: one-sentence description.'}
date: ${today}
category: ${category}
type: ${type || 'TODO'}
flavor: ${yamlList(flavor)}
season: ${yamlList(season)}
difficulty: ${difficulty}
prepMinutes: ${prepMinutes}
cookMinutes: ${cookMinutes}
servings: ${servings}
${cuisine ? `cuisine: ${cuisine}\n` : ''}diet: ${yamlList(diet)}
tags: ${yamlList(tags)}
ingredients:
  - { item: TODO, amount: "TODO" }
draft: true
---

## Method

1. TODO
`;

fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'index.md'), frontmatter);
console.log(`\nCreated src/content/recipes/${slug}/index.md (draft: true).`);
console.log('Next steps:');
console.log('  1. Fill in the ingredients and method.');
console.log('  2. Add photo.jpg to the same folder, then add `photo: ./photo.jpg` and `photoAlt: "..."`.');
console.log('  3. Set draft: false when it is ready to publish.');
console.log('  4. Run `npm run check-recipes` to catch common mistakes before committing.');
