// Copies a recipe-card photo into a content folder: bakes in EXIF rotation
// (phone photos are often stored sideways with an orientation flag) and
// strips metadata (including GPS) before it ever lands in the repo.
//
// Usage: node scripts/import-photo.mjs <source.jpeg> <dest.jpeg>
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [src, dest] = process.argv.slice(2);
if (!src || !dest) {
  console.error('Usage: node scripts/import-photo.mjs <source> <dest>');
  process.exit(1);
}

mkdirSync(dirname(dest), { recursive: true });
// Recipe photos never render wider than 1200px, so cap the source size —
// keeps the repo small and keeps Astro's dev-server image pipeline fast.
await sharp(src).rotate().resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 85 }).toFile(dest);
console.log(`Wrote ${dest}`);
