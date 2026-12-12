// Creates (or resets the password of) an admin login.
// Usage:  npm run admin:create -- <username> "<Full name>" [staff]
// You will be asked to type the password; it is never shown or stored in plain text.
import pg from 'pg';
import bcrypt from 'bcryptjs';
import readline from 'node:readline';

const [username, name = 'Owner', role = 'owner'] = process.argv.slice(2);
if (!username || !/^[a-z0-9._-]{3,32}$/i.test(username)) {
  console.error('Usage: npm run admin:create -- <username> "<Full name>" [staff]');
  process.exit(1);
}
if (!['owner', 'staff'].includes(role)) { console.error('Role must be owner or staff'); process.exit(1); }
const url = process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL is not set.'); process.exit(1); }

async function askPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = (s) => { if (s.includes('Password')) rl.output.write(s); };
  return new Promise((res) => rl.question('Password (min 8 characters): ', (a) => { rl.close(); console.log(); res(a); }));
}

const password = await askPassword();
if (!password || password.length < 8) { console.error('Password must be at least 8 characters.'); process.exit(1); }
const hash = await bcrypt.hash(password, 12);
const ssl = /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false };
const client = new pg.Client({ connectionString: url, ssl });
await client.connect();
await client.query(
  `insert into admins(username, name, password_hash, role) values (lower($1),$2,$3,$4)
   on conflict (username) do update set password_hash = excluded.password_hash, name = excluded.name, role = excluded.role`,
  [username, name, hash, role]);
await client.end();
console.log(`Admin "${username.toLowerCase()}" is ready. Sign in at /admin/login`);
