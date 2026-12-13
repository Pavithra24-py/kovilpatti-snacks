import ActionForm, { Submit } from '@/components/admin/ActionForm';
import { runSetup, resetPassword } from './actions';
import { pool } from '@/lib/db';
import { explainDbError } from '@/lib/dbcheck';

async function dbStatus() {
  try {
    const r = await pool().query("select to_regclass('public.admins') as t");
    if (!r.rows[0].t) return { ok: true, text: 'Database connected. Ready to set up.' };
    const n = await pool().query('select count(*)::int as n from admins');
    return n.rows[0].n > 0 ? { ok: true, done: true, text: 'Setup is already done. Sign in at /admin/login.' } : { ok: true, text: 'Database connected. Ready to set up.' };
  } catch (e) {
    return { ok: false, text: explainDbError(e) };
  }
}

export const metadata = { title: 'First-time setup', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function SetupPage() {
  const st = await dbStatus();
  return (
    <div className="min-h-screen bg-brand flex items-center justify-center p-5">
      <div className="w-full max-w-md card p-6 flex flex-col gap-4">
        <h1 className="text-2xl font-extrabold text-brand">First-time setup</h1>
        <p className="text-sm text-brand-muted">This creates the database tables, adds the 7 starting products and your owner login. It only works once.</p>
        <p className={`text-sm font-medium rounded-lg px-3 py-2 ${st.ok ? 'bg-[#E6F2E8] text-[#1F6B35]' : 'bg-[#F6E3E3] text-brand-dark'}`}>{st.ok ? '✓ ' : 'Problem: '}{st.text}</p>
        {st.done ? (
          <>
            <h2 className="text-lg font-bold">Forgot the owner password?</h2>
            <ActionForm action={resetPassword} className="flex flex-col gap-3">
              <label className="label">Setup key (the SETUP_KEY in your hosting settings)<input name="key" type="password" className="input" required /></label>
              <label className="label">Username<input name="username" className="input" autoCapitalize="none" defaultValue="pavithra" required /></label>
              <label className="label">New password (8+ characters)<input name="password" type="password" className="input" autoComplete="new-password" required minLength={8} /></label>
              <Submit className="btn-primary h-12" pending="Saving…">Set new password</Submit>
            </ActionForm>
          </>
        ) : (
        <ActionForm action={runSetup} className="flex flex-col gap-3">
          <label className="label">Setup key (the SETUP_KEY you added in Vercel)<input name="key" type="password" className="input" required /></label>
          <label className="label">Your name<input name="name" className="input" placeholder="e.g. Owner" /></label>
          <label className="label">Choose a username<input name="username" className="input" autoCapitalize="none" required /></label>
          <label className="label">Choose a password (8+ characters)<input name="password" type="password" className="input" autoComplete="new-password" required minLength={8} /></label>
          <Submit className="btn-primary h-12" pending="Setting up… (takes a few seconds)">Set up the shop</Submit>
        </ActionForm>
        )}
      </div>
    </div>
  );
}
