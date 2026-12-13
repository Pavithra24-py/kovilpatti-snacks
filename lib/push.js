import webpush from 'web-push';
import { query, one } from './db';

// Phone/browser push notifications for the owner dashboard.
// Keys are created automatically the first time and kept in the database (no extra setup).
let ready = null;
async function init() {
  await query(`create table if not exists push_subscriptions (
    id serial primary key,
    admin_id int references admins(id) on delete cascade,
    endpoint text not null unique,
    p256dh text not null,
    auth text not null,
    created_at timestamptz not null default now())`);
  let pub = await one("select value from settings where key = 'vapid_public'");
  let priv = await one("select value from settings where key = 'vapid_private'");
  if (!pub || !priv) {
    const k = webpush.generateVAPIDKeys();
    await query("insert into settings(key, value) values ('vapid_public',$1), ('vapid_private',$2) on conflict (key) do nothing", [k.publicKey, k.privateKey]);
    pub = await one("select value from settings where key = 'vapid_public'");
    priv = await one("select value from settings where key = 'vapid_private'");
  }
  webpush.setVapidDetails('mailto:admin@kovilpatti-snacks.app', pub.value, priv.value);
  return pub.value;
}
export async function publicKey() {
  if (!ready) ready = init().catch((e) => { ready = null; throw e; });
  return ready;
}

export async function saveSubscription(adminId, sub) {
  await publicKey();
  if (!sub?.endpoint || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) throw new Error('Bad subscription');
  await query(
    `insert into push_subscriptions(admin_id, endpoint, p256dh, auth) values ($1,$2,$3,$4)
     on conflict (endpoint) do update set admin_id = excluded.admin_id, p256dh = excluded.p256dh, auth = excluded.auth`,
    [adminId, String(sub.endpoint).slice(0, 1000), String(sub.keys.p256dh).slice(0, 200), String(sub.keys.auth).slice(0, 200)]);
}

export async function removeSubscription(endpoint) {
  await publicKey();
  await query('delete from push_subscriptions where endpoint = $1', [endpoint]);
}

// Returns how many devices were notified.
export async function pushToAdmins(payload) {
  await publicKey();
  const subs = await query('select * from push_subscriptions');
  let sent = 0;
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 24 });
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await query('delete from push_subscriptions where id = $1', [s.id]);
      else console.error('push failed', e.statusCode, e.body);
    }
  }));
  return sent;
}
