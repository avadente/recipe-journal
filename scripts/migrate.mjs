#!/usr/bin/env node
// Applies scripts/schema.sql to the Supabase Postgres database. Run with
// `npm run migrate` after pulling env vars (`vercel env pull .env.local`).
import fs from 'node:fs';
import pg from 'pg';

for (const line of fs.readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m) process.env[m[1]] = m[2].replace(/\r$/, '').replace(/^"(.*)"$/, '$1');
}

const sql = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const connectionString = process.env.POSTGRES_URL_NON_POOLING.replace(/\?sslmode=require$/, '');
const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });

try {
  await client.connect();
  await client.query(sql);
  console.log('Schema applied successfully.');
} catch (err) {
  console.error('FAILED:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
