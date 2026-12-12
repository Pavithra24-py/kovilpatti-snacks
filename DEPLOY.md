# Putting Kovilpatti Snacks online: step-by-step

This guide is written for someone who is not a developer. It takes about **30–45 minutes**.
You will create three free accounts and copy a few values between them. No coding needed.

| Service | What it does | Cost to start |
|---|---|---|
| **GitHub** (github.com) | Stores the app's code | Free |
| **Supabase** (supabase.com) | The database: products, orders, customers | Free plan |
| **Vercel** (vercel.com) | Runs the website and gives you the link | Free plan |

> Tip: open a notes file and paste the values from each step into it as you go.

---

## Step 1: Put the code on GitHub

1. Go to **github.com** and sign up (or sign in).
2. Click **+** (top right) → **New repository**.
   - Name: `kovilpatti-snacks`
   - Choose **Private**
   - Click **Create repository**.
3. On the next page, click **"uploading an existing file"**.
4. Unzip `kovilpatti-snacks.zip` on your computer. Open the folder, select **everything inside it**, and drag it into the GitHub page.
5. Wait for the upload to finish, then click **Commit changes**.

---

## Step 2: Create the database (Supabase)

1. Go to **supabase.com** → **Start your project** → sign in with GitHub.
2. Click **New project**.
   - Name: `kovilpatti-snacks`
   - **Database password**: click *Generate a password*, then **copy it into your notes**. You need it in a minute.
   - Region: **South Asia (Mumbai)**, which is closest to Chennai.
   - Click **Create new project** and wait 1–2 minutes.
3. Click the **Connect** button at the top of the project page.
4. Find **Transaction pooler** and copy the connection string (it starts with `postgresql://` and ends with `:6543/postgres`).
5. In your notes, replace `[YOUR-PASSWORD]` in that string with the database password from step 2.
   This full line is your **DATABASE_URL**.

---

## Step 3: Put the website online (Vercel)

1. Go to **vercel.com** → **Sign up** → **Continue with GitHub**.
2. Click **Add New… → Project**, find `kovilpatti-snacks` and click **Import**.
3. Open **Environment Variables** and add these four, one by one (Name → Value):

| Name | Value |
|---|---|
| `DATABASE_URL` | the line from Step 2 |
| `SESSION_SECRET` | any long random text, **at least 32 characters**. Use a password generator and make it 40+ characters. Never share it. |
| `SETUP_KEY` | a secret word of 12+ characters that you choose (used once in Step 4) |
| `SITE_URL` | leave as `https://example.com` for now; you fix it in step 5 |

4. Click **Deploy** and wait about 2 minutes. You'll get a link like `https://kovilpatti-snacks.vercel.app`.
5. Go to **Settings → Environment Variables**, edit `SITE_URL` and paste your real link. Then go to **Deployments → ⋯ → Redeploy**.
   (`SITE_URL` is used for the tracking links inside WhatsApp and email messages.)

---

## Step 4: First-time setup (creates products and your login)

1. Open `https://YOUR-LINK/setup` (for example `https://kovilpatti-snacks.vercel.app/setup`).
2. Enter your **SETUP_KEY**, your name, and a **username and password** for the owner dashboard.
3. Click **Set up the shop**. This creates the database tables, adds the 7 products with their photos, and creates your login.
4. **Afterwards:** in Vercel, delete the `SETUP_KEY` variable and redeploy. The setup page also refuses to run a second time once a login exists.

---

## Step 5: Owner settings (5 minutes)

1. Open `https://YOUR-LINK/admin` and sign in.
2. **Settings**:
   - Check the **WhatsApp number** (7604809559 is already filled in).
   - Add your **UPI ID**. Until you add one, the UPI option stays hidden at checkout and customers can only choose cash on delivery.
   - Check the delivery fee (₹40), free delivery above ₹499, delivery time (2–4 days) and area (Chennai).
3. **Products**: add ingredients from the packets when you have them. You can change prices, add pack sizes (e.g. 500 g), upload photos, mark items out of stock, or hide them. Changes show to customers straight away.
4. On the **owner's phone**, open `/admin` in Chrome:
   - Tap **"Turn on new-order alerts on this device"** and allow notifications.
   - Chrome menu ⋮ → **Add to Home screen**, so the dashboard opens like an app.
5. **Staff**: Settings → *Staff logins* lets you add a login for someone who helps you. Staff can handle orders and products, but can't change settings.

---

## Step 6: Test with friends and family

Share your link on WhatsApp. On Android, customers can tap Chrome ⋮ → **Add to Home screen / Install app** to get an app icon.

Before sharing widely, do one full test yourself:

- [ ] Place an order on your phone (try both Cash and UPI).
- [ ] Tap **"Send order on WhatsApp"** on the confirmation page and check the message arrives at the shop number.
- [ ] In the dashboard, the order appears (with a sound if the dashboard is open). **Accept** it.
- [ ] Go to **Supplier**: check the packet totals, then tap **Mark as placed**.
- [ ] Open the supplier order, enter received packets and set **Received**. Customer orders move to *Ready for dispatch*.
- [ ] On the order page, change status to **Shipped → Out for delivery → Delivered**, and use the green **Send update on WhatsApp** button each time.
- [ ] On your phone, **My orders** shows the latest status.
- [ ] Reports → download a CSV and open it in Google Sheets or Excel.

To remove test orders before going live, ask a developer (or me) to clear them. There's no delete button, on purpose, so real orders can't be removed by accident.

---

## Daily routine for the owner

1. New order arrives → open it → **Accept** (or Reject with a reason).
2. When it's time to buy stock → **Supplier** page → **Send list to supplier on WhatsApp** → **Mark as placed**.
3. Supplier confirms or ships → update the supplier order status (customer orders update automatically).
4. Stock arrives → enter received packets → **Received**. If anything is short, the page shows which customers are affected.
5. Deliver → update each order's status and tap **Send update on WhatsApp**.
6. UPI orders: when the money arrives, set Payment → **Received**.

---

## Notifications: what works today, and what can be added

**Working now, no extra setup:**
- **In-app:** new orders show on the dashboard with a sound, and a phone notification if you turned alerts on. The sound and phone alert only work while the dashboard is open on that phone (it checks every 20 seconds).
- **WhatsApp buttons:** after ordering, customers can send their order to the shop's WhatsApp with one tap. The owner can send status updates to customers with one tap. These open WhatsApp with the message already typed; you press send. They are free.
- **Tracking page:** customers always see the live status under **My orders**.

**Optional: automatic emails (Resend).** Needs a domain name you own (see below).
1. Sign up at resend.com, add and verify your domain, and create an API key.
2. In Vercel, add `RESEND_API_KEY`, `EMAIL_FROM` (for example `Kovilpatti Snacks <orders@yourdomain.in>`) and `OWNER_EMAIL` (where new-order alerts go). Then redeploy.
3. The owner gets an email for every order. Customers who gave an email get a receipt and status updates.

**Optional: fully automatic WhatsApp messages (Meta WhatsApp Business Cloud API).**
This needs a Meta Business account, business verification, and a phone number that is **not** already used in the WhatsApp app. You also need a message template approved by Meta. Meta charges per conversation. Once you have them:
- Create a template with 3 variables: `{{1}}` customer name, `{{2}}` order ID, `{{3}}` status.
- In Vercel, add `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE` (the template name) and `WHATSAPP_TEMPLATE_LANG` (for example `en`).

The dashboard's **Settings** page always shows honestly which of these are working. Each order page shows whether automatic messages were sent, failed, or are not set up. A failed email or WhatsApp message never stops an order from being saved.

---

## Your own domain (optional)

1. Buy a name like `kovilpattisnacks.in` from any domain seller (GoDaddy, Hostinger, Namecheap, BigRock and so on).
2. In Vercel: **Settings → Domains → Add**, type your domain, and follow the DNS instructions it shows. You copy two values into your domain seller's DNS page.
3. Update `SITE_URL` to the new address and redeploy.

---

## Good to know

- **Free plan limits:** the free plans are plenty for a small shop. Supabase may **pause a free project after about a week with no activity**. If the site shows an error after a quiet period, open Supabase and click *Restore*. Upgrading Supabase removes this.
- **Backups:** download *Reports → All orders* as CSV now and then. Supabase also keeps backups on paid plans.
- **Security:** all prices and totals are worked out on the server, so a customer cannot change them. Customers can only see their own orders: each order has a private link, and finding an order also needs the matching mobile number. The owner dashboard needs a login, passwords are stored encrypted, and repeated wrong logins are blocked for 15 minutes.
- **Product photos** are stored in the database, so there's no extra storage service to set up.

---

## Later: Google Play Store

The app is already a **PWA** (installable web app), which is the usual route to the Play Store:

1. Create a Google Play Developer account. Google charges a one-time registration fee; check the current amount on the Play Console signup page.
2. Go to **pwabuilder.com**, enter your site link, and choose **Android → Generate package**. This wraps your website as an Android app (a "Trusted Web Activity").
3. PWABuilder gives you an `assetlinks.json` file. Put it in the project at `public/.well-known/assetlinks.json` and redeploy, so the app opens without a browser bar.
4. Upload the package in the Play Console. Use `https://YOUR-LINK/privacy` as your privacy policy link. Add screenshots, then submit for review.

Because the Android app shows the same website, every change you make in the dashboard appears in the app too. You never need to "update" the app for product or price changes.

---

## For developers

```bash
npm install
cp .env.example .env.local     # fill DATABASE_URL and SESSION_SECRET
npm run db:setup               # tables + starting products (safe to re-run)
npm run admin:create -- owner "Owner Name"
npm run dev                    # http://localhost:3000  (dashboard: /admin)
```

Stack: Next.js 15 (App Router) · PostgreSQL via `pg` (Supabase or Neon) · bcrypt + signed HttpOnly cookie for admin sessions · Tailwind CSS.
Schema: `scripts/schema.sql`. Business rules live in `lib/orders.js` (server-side order validation and pricing) and `app/admin/actions.js`.
