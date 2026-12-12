// Creates the tables and adds the starting product catalogue.
// Run once:  npm run db:setup     (safe to run again: never duplicates products or deletes orders)
import path from 'node:path';
import pg from 'pg';
import { setupDatabase } from '../lib/setup.mjs';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. Add it to .env.local (see DEPLOY.md).');
  process.exit(1);
}
const ssl = /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false };
const client = new pg.Client({ connectionString: url, ssl });
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
await client.connect();
try {
  await setupDatabase(client, root, console.log);
  console.log('Done.');
} finally {
  await client.end();
}
