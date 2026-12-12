import pg from 'pg';

// Keep plain dates (e.g. supplier expected date) as 'YYYY-MM-DD' text, avoiding timezone shifts.
pg.types.setTypeParser(1082, (v) => v);

const globalForPg = globalThis;
function makePool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const ssl = /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false };
  return new pg.Pool({ connectionString: url, ssl, max: 5, idleTimeoutMillis: 20000 });
}

export function pool() {
  if (!globalForPg.__snacksPool) globalForPg.__snacksPool = makePool();
  return globalForPg.__snacksPool;
}

export async function query(text, params = []) {
  const res = await pool().query(text, params);
  return res.rows;
}

export async function one(text, params = []) {
  const rows = await query(text, params);
  return rows[0] || null;
}

export async function tx(fn) {
  const client = await pool().connect();
  try {
    await client.query('begin');
    const out = await fn(client);
    await client.query('commit');
    return out;
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
}
