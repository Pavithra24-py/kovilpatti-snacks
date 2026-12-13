'use client';
import { startTransition, useActionState, useState } from 'react';
import { customerLogin, customerRegister } from './actions';

function useForm(action) {
  const [state, run, pending] = useActionState(action, null);
  const onSubmit = (e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => run(fd)); };
  return [state, onSubmit, pending];
}

export default function AuthForms({ next, whatsapp }) {
  const [tab, setTab] = useState('login');
  const [loginState, onLogin, loggingIn] = useForm(customerLogin);
  const [regState, onRegister, registering] = useForm(customerRegister);
  const Msg = ({ s }) => s?.message ? <p role="alert" className={`text-sm font-medium rounded-lg px-3 py-2 ${s.ok ? 'bg-[#E6F2E8] text-[#1F6B35]' : 'bg-[#F6E3E3] text-brand-dark'}`}>{s.message}</p> : null;

  return (
    <div className="p-4 flex flex-col gap-4">
      <div className="grid grid-cols-2 bg-white rounded-2xl p-1">
        {[['login', 'Log in'], ['register', 'Create account']].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k}
            className={`h-11 rounded-xl text-[15px] font-semibold ${tab === k ? 'bg-brand text-brand-cream' : 'text-brand-muted'}`}>{l}</button>
        ))}
      </div>

      {tab === 'login' ? (
        <form onSubmit={onLogin} className="card p-4 flex flex-col gap-3">
          <input type="hidden" name="next" value={next} />
          <label className="label">Mobile number<input name="phone" className="input" inputMode="numeric" autoComplete="tel-national" maxLength={10} required /></label>
          <label className="label">Password<input name="password" type="password" className="input" autoComplete="current-password" required /></label>
          <Msg s={loginState} />
          <button className="btn-primary h-12" disabled={loggingIn}>{loggingIn ? 'Logging in…' : 'Log in'}</button>
          <p className="text-[13px] text-brand-muted">Forgot your password? <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hi, I forgot my Kovilpatti Snacks account password.')}`} target="_blank" rel="noopener noreferrer" className="text-brand font-semibold underline">Message us on WhatsApp</a> and we will reset it.</p>
        </form>
      ) : (
        <form onSubmit={onRegister} className="card p-4 flex flex-col gap-3">
          <input type="hidden" name="next" value={next} />
          <label className="label">Your name<input name="name" className="input" autoComplete="name" required /></label>
          <label className="label">Mobile number (WhatsApp)<input name="phone" className="input" inputMode="numeric" autoComplete="tel-national" maxLength={10} required /></label>
          <label className="label"><span>Email <span className="font-normal text-brand-muted">(optional)</span></span><input name="email" type="email" className="input" autoComplete="email" /></label>
          <label className="label">Choose a password (6+ characters)<input name="password" type="password" className="input" autoComplete="new-password" minLength={6} required /></label>
          {regState?.needsOrderCode && (
            <label className="label">One of your past order IDs<input name="order_code" className="input uppercase" placeholder="KS-1001" required /></label>
          )}
          <Msg s={regState} />
          <button className="btn-primary h-12" disabled={registering}>{registering ? 'Creating account…' : 'Create account'}</button>
          <p className="text-[13px] text-brand-muted">Your past orders from this number will appear in your account.</p>
        </form>
      )}
    </div>
  );
}
