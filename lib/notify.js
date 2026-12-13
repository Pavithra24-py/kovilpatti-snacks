import { query } from './db';
import { customerLabel } from './status';
import { rupees, weight } from './format';
import { pushToAdmins } from './push';

// ---------- What is actually configured (shown honestly in Settings) ----------
export function channelStatus() {
  return {
    email: !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
    ownerEmail: process.env.OWNER_EMAIL || '',
    whatsappApi: !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_TEMPLATE),
  };
}

export const siteUrl = () => (process.env.SITE_URL || '').replace(/\/$/, '');

export function waLink(phone, text) {
  const p = String(phone || '').replace(/\D/g, '');
  const full = p.length === 10 ? '91' + p : p;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function trackUrl(order) {
  return `${siteUrl()}/track/${order.code}?t=${order.access_token}`;
}

export function itemsText(items) {
  return items.map((i) => `• ${i.product_name} ${weight(i.weight_grams)} × ${i.quantity} = ${rupees(i.line_total)}`).join('\n');
}

// Message a customer sends to the shop after ordering (opens their WhatsApp; free, no API needed).
export function orderToShopText(order, items) {
  return [
    `Hi Kovilpatti Snacks, I just placed order ${order.code}.`,
    itemsText(items),
    `Total: ${rupees(order.total)} (${order.payment_method === 'upi' ? 'UPI' : 'Cash on delivery'})`,
    `Name: ${order.customer_name}`,
    `Address: ${order.address_line}, ${order.area} ${order.pincode}`,
  ].join('\n');
}

// Message the owner sends to a customer when the status changes (opens owner's WhatsApp).
export function statusUpdateText(order, status, note) {
  const lines = [`Hi ${order.customer_name}, your Kovilpatti Snacks order ${order.code} is now: *${customerLabel(status)}*.`];
  if (note) lines.push(note);
  if (status === 'shipped' && order.tracking_number) lines.push(`Tracking: ${order.courier ? order.courier + ' ' : ''}${order.tracking_number}`);
  const url = siteUrl() ? trackUrl(order) : '';
  if (url) lines.push(`Track your order: ${url}`);
  lines.push('Thank you!');
  return lines.join('\n');
}

// WhatsApp alert to the shop owner's own number via CallMeBot (free service; the owner activates it once from their phone).
async function ownerWhatsAppConfig() {
  const rows = await query("select key, value from settings where key in ('owner_alert_phone','callmebot_apikey')");
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const phone = (s.owner_alert_phone || '').replace(/\D/g, '');
  return { phone: phone.length === 10 ? '91' + phone : phone, apikey: (s.callmebot_apikey || '').trim() };
}

export async function sendOwnerWhatsApp(text) {
  const { phone, apikey } = await ownerWhatsAppConfig();
  if (!phone || !apikey) return { configured: false };
  const url = `https://api.callmebot.com/whatsapp.php?phone=%2B${phone}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apikey)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  const body = (await res.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!res.ok || /error|invalid|not\s+valid|blocked|wrong/i.test(body) && !/queued|sent/i.test(body)) throw new Error(`WhatsApp alert failed: ${body.slice(0, 160)}`);
  return { configured: true, recipient: '+' + phone };
}

export function ownerOrderText(order, items) {
  const lines = [
    `New order ${order.code} · ${rupees(order.total)}`,
    `${order.customer_name} · +91 ${order.customer_phone}`,
    itemsText(items),
    `${order.payment_method === 'upi' ? 'UPI' : 'Cash on delivery'} · ${order.area} ${order.pincode}`,
  ];
  if (order.instructions) lines.push(`Note: ${order.instructions}`);
  if (siteUrl()) lines.push(`Open: ${siteUrl()}/admin/orders/${order.id}`);
  return lines.join('\n');
}

async function log(n) {
  await query(
    `insert into notifications(order_id, channel, audience, recipient, message, status, error) values ($1,$2,$3,$4,$5,$6,$7)`,
    [n.orderId || null, n.channel, n.audience, n.recipient || null, n.message, n.status, n.error || null]);
}

async function sendEmail(to, subject, text) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text }),
  });
  if (!res.ok) throw new Error(`Email failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
}

// WhatsApp Cloud API (Meta). Needs an approved template with 3 body variables: {{1}} name, {{2}} order code, {{3}} status.
async function sendWhatsAppTemplate(phone, params) {
  const p = String(phone).replace(/\D/g, '');
  const to = p.length === 10 ? '91' + p : p;
  const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to, type: 'template',
      template: {
        name: process.env.WHATSAPP_TEMPLATE,
        language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en' },
        components: [{ type: 'body', parameters: params.map((t) => ({ type: 'text', text: String(t) })) }],
      },
    }),
  });
  if (!res.ok) throw new Error(`WhatsApp API failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
}

async function attempt(base, configured, fn) {
  if (!configured) return log({ ...base, status: 'not_configured' });
  try {
    await fn();
    await log({ ...base, status: 'sent' });
  } catch (e) {
    await log({ ...base, status: 'failed', error: String(e.message || e).slice(0, 500) });
  }
}

// Called after an order is saved. Never throws: a notification problem must not lose an order.
export async function notifyNewOrder(order, items) {
  try {
    const ch = channelStatus();
    const summary = `${itemsText(items)}\nTotal: ${rupees(order.total)}`;
    await log({ orderId: order.id, channel: 'in_app', audience: 'owner', message: `New order ${order.code}`, status: 'sent' });
    // Phone / laptop notification to every device where the owner turned on alerts.
    try {
      const n = await pushToAdmins({ title: `New order ${order.code} · ${rupees(order.total)}`, body: `${order.customer_name} · ${items.map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}`, url: `/admin/orders/${order.id}`, tag: order.code });
      await log({ orderId: order.id, channel: 'in_app', audience: 'owner', message: `Phone alert to ${n} device(s)`, status: n ? 'sent' : 'not_configured' });
    } catch (e) {
      await log({ orderId: order.id, channel: 'in_app', audience: 'owner', message: 'Phone alert', status: 'failed', error: String(e.message || e).slice(0, 300) });
    }
    // WhatsApp alert to the owner's own number.
    try {
      const r = await sendOwnerWhatsApp(ownerOrderText(order, items));
      await log({ orderId: order.id, channel: 'whatsapp_api', audience: 'owner', recipient: r.recipient, message: `New order ${order.code}`, status: r.configured ? 'sent' : 'not_configured' });
    } catch (e) {
      await log({ orderId: order.id, channel: 'whatsapp_api', audience: 'owner', message: `New order ${order.code}`, status: 'failed', error: String(e.message || e).slice(0, 300) });
    }
    await attempt(
      { orderId: order.id, channel: 'email', audience: 'owner', recipient: ch.ownerEmail, message: `New order ${order.code}` },
      ch.email && !!ch.ownerEmail,
      () => sendEmail(ch.ownerEmail, `New order ${order.code} · ${rupees(order.total)}`,
        `${order.customer_name} (${order.customer_phone})\n${order.address_line}, ${order.area} ${order.pincode}\n\n${summary}\n\nInstructions: ${order.instructions || '-'}`));
    if (order.customer_email) {
      await attempt(
        { orderId: order.id, channel: 'email', audience: 'customer', recipient: order.customer_email, message: `Order ${order.code} received` },
        ch.email,
        () => sendEmail(order.customer_email, `We received your order ${order.code}`,
          `Hi ${order.customer_name},\n\nThank you for ordering from Kovilpatti Snacks.\n\n${summary}\n\nTrack your order: ${trackUrl(order)}`));
    }
    await attempt(
      { orderId: order.id, channel: 'whatsapp_api', audience: 'customer', recipient: order.customer_phone, message: `Order ${order.code}: Order placed` },
      ch.whatsappApi,
      () => sendWhatsAppTemplate(order.customer_phone, [order.customer_name, order.code, customerLabel('placed')]));
  } catch (e) {
    console.error('notifyNewOrder failed', e);
  }
}

export async function notifyStatusChange(order, status, note, prevStatus) {
  // Customers see both supplier steps as one step, so don't message them twice.
  if (prevStatus && customerLabel(prevStatus) === customerLabel(status)) return;
  try {
    const ch = channelStatus();
    if (order.customer_email) {
      await attempt(
        { orderId: order.id, channel: 'email', audience: 'customer', recipient: order.customer_email, message: `Order ${order.code}: ${customerLabel(status)}` },
        ch.email,
        () => sendEmail(order.customer_email, `Order ${order.code}: ${customerLabel(status)}`, statusUpdateText(order, status, note)));
    }
    await attempt(
      { orderId: order.id, channel: 'whatsapp_api', audience: 'customer', recipient: order.customer_phone, message: `Order ${order.code}: ${customerLabel(status)}` },
      ch.whatsappApi,
      () => sendWhatsAppTemplate(order.customer_phone, [order.customer_name, order.code, customerLabel(status)]));
  } catch (e) {
    console.error('notifyStatusChange failed', e);
  }
}

// Tell the owner (phone alert + WhatsApp) that a customer cancelled.
export async function notifyCustomerCancelled(order, note) {
  const title = `Order ${order.code} cancelled by customer`;
  const body = `${order.customer_name} · ${rupees(order.total)}${note && note.includes(':') ? ' · ' + note.split(':').slice(1).join(':').trim() : ''}`;
  try {
    const n = await pushToAdmins({ title, body, url: `/admin/orders/${order.id}`, tag: order.code + '-cancel' });
    await log({ orderId: order.id, channel: 'in_app', audience: 'owner', message: title, status: n ? 'sent' : 'not_configured' });
  } catch (e) { console.error('cancel push failed', e); }
  try {
    const r = await sendOwnerWhatsApp(`${title}\n${body}${siteUrl() ? `\nOpen: ${siteUrl()}/admin/orders/${order.id}` : ''}`);
    await log({ orderId: order.id, channel: 'whatsapp_api', audience: 'owner', recipient: r.recipient, message: title, status: r.configured ? 'sent' : 'not_configured' });
  } catch (e) {
    await log({ orderId: order.id, channel: 'whatsapp_api', audience: 'owner', message: title, status: 'failed', error: String(e.message || e).slice(0, 300) });
  }
}
