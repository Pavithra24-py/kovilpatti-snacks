import { getAdmin } from '@/lib/auth';
import { one } from '@/lib/db';

export async function GET() {
  if (!(await getAdmin())) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const r = await one(`select
      (select count(*)::int from orders where status = 'placed' and not seen_by_admin) as unseen,
      (select id from orders order by id desc limit 1) as latest_id,
      (select code from orders order by id desc limit 1) as latest_code`);
  return Response.json({ unseen: r.unseen, latestId: r.latest_id, latestCode: r.latest_code }, { headers: { 'Cache-Control': 'no-store' } });
}
