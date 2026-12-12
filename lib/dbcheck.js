// Turns database connection errors into plain-English advice (never shows the password).
export function explainDbError(e) {
  const url = process.env.DATABASE_URL || '';
  const msg = String(e?.message || e || '');
  if (!url) return 'DATABASE_URL is missing in Vercel → Settings → Environment Variables. Add it, then Redeploy.';
  if (url.includes('[YOUR-PASSWORD]') || url.includes('YOUR-PASSWORD')) return 'DATABASE_URL still contains [YOUR-PASSWORD]. Replace it (including the brackets) with your Supabase database password, then Redeploy.';
  if (!/^postgres(ql)?:\/\//.test(url.trim())) return 'DATABASE_URL should start with postgresql://. Copy it again from Supabase → Connect → Connection String → Transaction pooler.';
  if (url !== url.trim()) return 'DATABASE_URL has an extra space at the start or end. Edit it in Vercel, remove the space, then Redeploy.';
  if (e?.code === '28P01' || /password authentication failed/i.test(msg)) return 'The database password inside DATABASE_URL is wrong. In Supabase → Project Settings → Database you can reset the password, then put the new one in DATABASE_URL and Redeploy.';
  if (/tenant or user not found/i.test(msg)) return 'The first part of DATABASE_URL is wrong. Use the "Transaction pooler" address from Supabase → Connect (it starts with postgresql://postgres.<project-id>:).';
  if (e?.code === 'ENOTFOUND' || /getaddrinfo/i.test(msg)) return 'The database address in DATABASE_URL could not be found. Copy the "Transaction pooler" address from Supabase again.';
  if (/ETIMEDOUT|ECONNREFUSED|timeout/i.test(msg)) return 'Could not reach the database. Check that the Supabase project is running (not paused) and that DATABASE_URL uses the Transaction pooler address (port 6543).';
  if (/URI malformed|Invalid URL|ERR_INVALID_URL/i.test(msg)) return 'DATABASE_URL looks broken. If your password has symbols like @ # / ?, reset the Supabase password to letters and numbers only, update DATABASE_URL, then Redeploy.';
  return 'Database error: ' + msg.replace(/postgres(ql)?:\/\/[^\s]+/gi, '[address hidden]').slice(0, 200);
}
