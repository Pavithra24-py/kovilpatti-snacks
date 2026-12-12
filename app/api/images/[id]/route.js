import { one } from '@/lib/db';

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response('Not found', { status: 404 });
  const img = await one('select mime, data from images where id = $1', [id]);
  if (!img) return new Response('Not found', { status: 404 });
  // Each upload gets a new id, so the image at this address never changes: cache it for a year.
  return new Response(img.data, { headers: { 'Content-Type': img.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
