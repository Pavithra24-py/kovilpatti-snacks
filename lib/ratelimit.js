import { one } from './db';

// Simple fixed-window limit stored in the database (works across server instances).
export async function rateLimit(key, limit, windowSeconds) {
  const row = await one(
    `insert into rate_limits(key, count, window_start) values ($1, 1, now())
     on conflict (key) do update set
       count = case when rate_limits.window_start < now() - make_interval(secs => $2) then 1 else rate_limits.count + 1 end,
       window_start = case when rate_limits.window_start < now() - make_interval(secs => $2) then now() else rate_limits.window_start end
     returning count`,
    [key, windowSeconds]);
  return row.count <= limit;
}

export async function clientIp(headersList) {
  const h = headersList;
  return (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
}
