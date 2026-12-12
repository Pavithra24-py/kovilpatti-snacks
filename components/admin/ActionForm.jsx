'use client';
import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';

const PendingCtx = createContext(null);

export function Submit({ children, className = 'btn-primary h-11 px-5', pending: pendingText = 'Saving…', confirm }) {
  const ctx = useContext(PendingCtx);
  const status = useFormStatus();
  const pending = ctx ?? status.pending;
  return (
    <button type="submit" disabled={pending} className={className}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {pending ? pendingText : children}
    </button>
  );
}

// A form wired to a server action that returns { ok, message }.
// Submits without React's automatic form reset, so typed values stay if something needs fixing.
export default function ActionForm({ action, children, className = '', resetOnSuccess = false }) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef(null);
  useEffect(() => { if (state?.ok && resetOnSuccess) ref.current?.reset(); }, [state, resetOnSuccess]);
  return (
    <PendingCtx.Provider value={pending}>
      <form ref={ref} className={className} noValidate={false}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget, e.nativeEvent.submitter);
          startTransition(() => formAction(fd));
        }}>
        {children}
        {state?.message && (
          <p role="status" className={`text-sm font-medium rounded-lg px-3 py-2 ${state.ok ? 'bg-[#E6F2E8] text-[#1F6B35]' : 'bg-[#F6E3E3] text-brand-dark'}`}>{state.message}</p>
        )}
      </form>
    </PendingCtx.Provider>
  );
}
