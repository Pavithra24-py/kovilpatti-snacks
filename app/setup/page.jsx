import ActionForm, { Submit } from '@/components/admin/ActionForm';
import { runSetup } from './actions';

export const metadata = { title: 'First-time setup', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default function SetupPage() {
  return (
    <div className="min-h-screen bg-brand flex items-center justify-center p-5">
      <div className="w-full max-w-md card p-6 flex flex-col gap-4">
        <h1 className="text-2xl font-extrabold text-brand">First-time setup</h1>
        <p className="text-sm text-brand-muted">This creates the database tables, adds the 7 starting products and your owner login. It only works once.</p>
        <ActionForm action={runSetup} className="flex flex-col gap-3">
          <label className="label">Setup key (the SETUP_KEY you added in Vercel)<input name="key" type="password" className="input" required /></label>
          <label className="label">Your name<input name="name" className="input" placeholder="e.g. Owner" /></label>
          <label className="label">Choose a username<input name="username" className="input" autoCapitalize="none" required /></label>
          <label className="label">Choose a password (8+ characters)<input name="password" type="password" className="input" autoComplete="new-password" required minLength={8} /></label>
          <Submit className="btn-primary h-12" pending="Setting up… (takes a few seconds)">Set up the shop</Submit>
        </ActionForm>
      </div>
    </div>
  );
}
