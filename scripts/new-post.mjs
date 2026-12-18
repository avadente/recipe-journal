#!/usr/bin/env node
// Scaffolds a new journal post. Run with `npm run new-post`.

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

const JOURNAL_DIR = path.join(import.meta.dirname, '..', 'src', 'content', 'journal');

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
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const title = await ask('Title');
if (!title) {
  console.error('A title is required.');
  process.exit(1);
}
const slug = slugify(await ask('Slug', slugify(title)));
const description = await ask('One-line description (shows on the journal index)');
const hasPhotos = (await ask('Will this post have its own photos? (y/N)', 'n')).toLowerCase().startsWith('y');
rl?.close();

const today = new Date().toISOString().slice(0, 10);
const frontmatter = `---
title: ${title}
description: ${description || 'TODO: one-sentence description.'}
date: ${today}
draft: true
---

TODO: write the post.
`;

let filePath;
if (hasPhotos) {
  const dir = path.join(JOURNAL_DIR, slug);
  if (fs.existsSync(dir)) {
    console.error(`src/content/journal/${slug}/ already exists.`);
    process.exit(1);
  }
  fs.mkdirSync(dir, { recursive: true });
  filePath = path.join(dir, 'index.md');
} else {
  filePath = path.join(JOURNAL_DIR, `${slug}.md`);
  if (fs.existsSync(filePath)) {
    console.error(`src/content/journal/${slug}.md already exists.`);
    process.exit(1);
  }
}

fs.writeFileSync(filePath, frontmatter);
console.log(`\nCreated ${path.relative(path.join(import.meta.dirname, '..'), filePath)} (draft: true).`);
if (hasPhotos) console.log('Put any photos in the same folder, then reference one as `cover: ./photo.jpg` + `coverAlt: "..."` if you want a cover image.');
console.log('Set draft: false when it is ready to publish.');
