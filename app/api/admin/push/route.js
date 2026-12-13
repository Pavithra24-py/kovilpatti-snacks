import { getAdmin } from '@/lib/auth';
import { publicKey, saveSubscription, removeSubscription } from '@/lib/push';

export async function GET() {
  if (!(await getAdmin())) return Response.json({ error: 'Not signed in' }, { status: 401 });
  return Response.json({ publicKey: await publicKey() });
}

export async function POST(req) {
  const admin = await getAdmin();
  if (!admin) return Response.json({ error: 'Not signed in' }, { status: 401 });
  try {
    const body = await req.json();
    if (body.unsubscribe) await removeSubscription(String(body.endpoint || ''));
    else await saveSubscription(admin.id, body.subscription);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Could not save this device' }, { status: 400 });
  }
}
