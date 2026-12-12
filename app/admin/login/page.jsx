import ActionForm, { Submit } from '@/components/admin/ActionForm';
import { login } from '../actions';
import { LogoMark } from '@/components/icons';

export const metadata = { title: 'Owner login', robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-brand flex items-center justify-center p-5">
      <div className="w-full max-w-sm card p-6 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <LogoMark size={44} />
          <div className="flex flex-col leading-tight"><span className="text-xl font-extrabold text-brand">Kovilpatti Snacks</span><span className="text-sm text-brand-muted">Owner dashboard</span></div>
        </div>
        <ActionForm action={login} className="flex flex-col gap-3.5">
          <label className="label">Username<input name="username" className="input" autoComplete="username" required autoCapitalize="none" /></label>
          <label className="label">Password<input name="password" type="password" className="input" autoComplete="current-password" required /></label>
          <Submit className="btn-primary h-12" pending="Signing in…">Sign in</Submit>
        </ActionForm>
      </div>
    </div>
  );
}
