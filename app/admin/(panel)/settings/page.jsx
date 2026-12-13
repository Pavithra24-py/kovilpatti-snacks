import { query } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { channelStatus } from '@/lib/notify';
import ActionForm, { Submit } from '@/components/admin/ActionForm';
import { saveSettings, addAdmin, removeAdmin, changePassword, saveOwnerAlert } from '../../actions';

export const metadata = { title: 'Settings' };

const Status = ({ on, children }) => (
  <div className="flex items-start gap-3 py-2">
    <span className={`chip shrink-0 ${on ? 'bg-[#E6F2E8] text-[#1F6B35]' : 'bg-gray-100 text-gray-600'}`}>{on ? 'Working' : 'Not set up'}</span>
    <span className="text-sm">{children}</span>
  </div>
);

export default async function SettingsPage() {
  const admin = await requireAdmin();
  const rows = await query('select key, value from settings');
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const admins = await query('select id, name, username, role, created_at from admins order by id');
  const ch = channelStatus();
  const owner = admin.role === 'owner';
  const F = ({ k, label, hint, ...rest }) => (
    <label className="label">{label}<input name={k} defaultValue={s[k] || ''} className="input" disabled={!owner} {...rest} />{hint && <span className="text-xs font-normal text-brand-muted">{hint}</span>}</label>
  );

  return (
    <>
      <h1 className="text-[28px] font-extrabold">Settings</h1>

      <section className="card p-5 flex flex-col gap-3">
        <h2 className="text-lg font-bold">Shop</h2>
        <ActionForm action={saveSettings} className="flex flex-col gap-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <F k="shop_name" label="Shop name" required />
            <F k="whatsapp_number" label="Shop WhatsApp number" hint="Customers' WhatsApp buttons open a chat with this number" required />
            <F k="upi_id" label="UPI ID" placeholder="e.g. kovilpattisnacks@okaxis" hint="Leave empty to hide the UPI option at checkout" />
            <F k="upi_name" label="Name on UPI" />
            <F k="delivery_fee" label="Delivery fee (₹)" inputMode="numeric" required />
            <F k="free_delivery_above" label="Free delivery for orders above (₹)" inputMode="numeric" hint="0 = never free" required />
            <F k="processing_text" label="Expected delivery time" placeholder="2–4 days" />
            <F k="delivery_area" label="Delivery area" placeholder="Chennai" />
            <F k="max_qty_per_item" label="Max packets per item in one order" inputMode="numeric" required />
            <F k="offer_text" label="Special offer banner (optional)" placeholder="e.g. Pongal special: free delivery this week" hint="Shown on the home page when filled" />
          </div>
          {owner ? <div><Submit>Save settings</Submit></div> : <p className="text-sm text-brand-muted">Only the owner can change these.</p>}
        </ActionForm>
      </section>

      <section className="card p-5 flex flex-col gap-1">
        <h2 className="text-lg font-bold mb-1">Notifications</h2>
        <Status on>Phone / laptop alerts: tap "Get new-order alerts" at the top of the dashboard on each device. A notification arrives for every new order, even when the dashboard is closed.</Status>
        <Status on={!!(s.owner_alert_phone && s.callmebot_apikey)}>WhatsApp alert to the owner for every new order (set up below).</Status>
        <Status on>WhatsApp buttons: customers can send their order to the shop's WhatsApp, and you can send status updates to customers with one tap. These open WhatsApp with the message ready; you press send.</Status>
        <Status on={ch.email}>Automatic email (order alerts to {ch.ownerEmail || 'owner'}, receipts to customers who gave an email). Needs a Resend account. See DEPLOY.md.</Status>
        <Status on={ch.whatsappApi}>Automatic WhatsApp messages via Meta's WhatsApp Business API. Needs business verification and an approved message template. See DEPLOY.md.</Status>
      </section>

      {owner && (
        <section className="card p-5 flex flex-col gap-3">
          <h2 className="text-lg font-bold">WhatsApp alert for every new order</h2>
          <ol className="text-sm text-[#4A3426] list-decimal pl-5 flex flex-col gap-1">
            <li>On the phone that should get alerts, open <a href="https://www.callmebot.com/blog/free-api-whatsapp-messages/" target="_blank" rel="noopener noreferrer" className="text-brand underline">CallMeBot's WhatsApp page</a> and save the bot's phone number shown there in Contacts.</li>
            <li>From that phone's WhatsApp, send the bot this exact message: <b>I allow callmebot to send me messages</b></li>
            <li>The bot replies with an <b>APIKEY</b>. Enter it below with that phone's number and press Save: a test message is sent straight away.</li>
          </ol>
          <ActionForm action={saveOwnerAlert} className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
            <label className="label">WhatsApp number for alerts<input name="owner_alert_phone" defaultValue={s.owner_alert_phone || ''} className="input" inputMode="numeric" placeholder="10-digit number" /></label>
            <label className="label">APIKEY from the bot<input name="callmebot_apikey" defaultValue={s.callmebot_apikey || ''} className="input" autoComplete="off" /></label>
            <Submit className="btn-primary h-12 px-4" pending="Sending test…">Save &amp; test</Submit>
          </ActionForm>
          <p className="text-xs text-brand-muted">CallMeBot is a free third-party service that sends a message to your own WhatsApp. Its free version is meant for personal use and has no delivery guarantee, so also turn on phone alerts (button at the top of the dashboard) as a backup.</p>
        </section>
      )}

      {owner && (
        <section className="card p-5 flex flex-col gap-3">
          <h2 className="text-lg font-bold">Staff logins</h2>
          <div className="flex flex-col divide-y divide-[#F0E4CF] text-sm">
            {admins.map((a) => (
              <div key={a.id} className="py-2 flex justify-between items-center gap-2">
                <span><b>{a.name}</b> · {a.username} · {a.role}</span>
                {a.id !== admin.id && <form action={removeAdmin}><input type="hidden" name="id" value={a.id} /><Submit className="text-brand text-sm underline" pending="Removing…" confirm={`Remove login for ${a.username}?`}>Remove</Submit></form>}
              </div>
            ))}
          </div>
          <ActionForm action={addAdmin} resetOnSuccess className="grid sm:grid-cols-[1fr_1fr_1fr_120px_auto] gap-2 items-end">
            <label className="label">Name<input name="name" className="input" /></label>
            <label className="label">Username<input name="username" className="input" autoCapitalize="none" required /></label>
            <label className="label">Password<input name="password" type="password" className="input" autoComplete="new-password" required minLength={8} /></label>
            <label className="label">Role<select name="role" className="input"><option value="staff">Staff</option><option value="owner">Owner</option></select></label>
            <Submit className="btn-primary h-12 px-4">Add</Submit>
          </ActionForm>
          <p className="text-xs text-brand-muted">Staff can manage orders, products and suppliers. Only owners can change settings and logins.</p>
        </section>
      )}

      <section className="card p-5 flex flex-col gap-3">
        <h2 className="text-lg font-bold">Change my password</h2>
        <ActionForm action={changePassword} resetOnSuccess className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
          <label className="label">Current password<input name="current" type="password" className="input" autoComplete="current-password" required /></label>
          <label className="label">New password<input name="next" type="password" className="input" autoComplete="new-password" required minLength={8} /></label>
          <Submit className="btn-outline h-12 px-4">Change</Submit>
        </ActionForm>
      </section>
    </>
  );
}
