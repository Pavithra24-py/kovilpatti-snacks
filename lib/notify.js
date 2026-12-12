import { query } from './db';
import { statusLabel } from './status';
import { rupees, weight } from './format';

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
  const lines = [`Hi ${order.customer_name}, your Kovilpatti Snacks order ${order.code} is now: *${statusLabel(status)}*.`];
  if (note) lines.push(note);
  if (status === 'shipped' && order.tracking_number) lines.push(`Tracking: ${order.courier ? order.courier + ' ' : ''}${order.tracking_number}`);
  const url = siteUrl() ? trackUrl(order) : '';
  if (url) lines.push(`Track your order: ${url}`);
  lines.push('Thank you!');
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
      () => sendWhatsAppTemplate(order.customer_phone, [order.customer_name, order.code, statusLabel('placed')]));
  } catch (e) {
    console.error('notifyNewOrder failed', e);
  }
}

export async function notifyStatusChange(order, status, note) {
  try {
    const ch = channelStatus();
    if (order.customer_email) {
      await attempt(
        { orderId: order.id, channel: 'email', audience: 'customer', recipient: order.customer_email, message: `Order ${order.code}: ${statusLabel(status)}` },
        ch.email,
        () => sendEmail(order.customer_email, `Order ${order.code}: ${statusLabel(status)}`, statusUpdateText(order, status, note)));
    }
    await attempt(
      { orderId: order.id, channel: 'whatsapp_api', audience: 'customer', recipient: order.customer_phone, message: `Order ${order.code}: ${statusLabel(status)}` },
      ch.whatsappApi,
      () => sendWhatsAppTemplate(order.customer_phone, [order.customer_name, order.code, statusLabel(status)]));
  } catch (e) {
    console.error('notifyStatusChange failed', e);
  }
}
