import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from './AuthContext.tsx';
import { useToast } from '../../shared/components/Toast.tsx';

function AdminAuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mx-auto w-[min(100%,30rem)] py-[clamp(3rem,10vh,6rem)]" aria-labelledby="admin-auth-title">
    <p className="m-0 mb-2 font-mono text-[0.875rem] tracking-[0.08em] text-accent uppercase">Administrator</p>
    <h1 className="mb-6 font-mono font-medium leading-[1.25] text-text max-w-[18ch] mt-0 text-[clamp(1.75rem,5vw,2.5rem)]" id="admin-auth-title">{title}</h1>
    {children}
  </section>;
}

export function AdminLoginPage() {
  const toast = useToast();
  const { status, issue, signInWithPassword, signInWithGoogle } = useAdminAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const loginMessageHandled = useRef(false);

  useEffect(() => {
    if (location.state?.message && !loginMessageHandled.current) {
      loginMessageHandled.current = true;
      toast('success', String(location.state.message));
    }
  }, [location.state, toast]);

  if (status === 'admin') return <Navigate to="/admin/projects" replace />;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    const result = await signInWithPassword(email.trim(), password);
    if (result.error) toast('error', 'Sign-in failed. Check your details and try again.');
    setBusy(false);
  };
  const googleSignIn = async () => {
    setBusy(true);
    const result = await signInWithGoogle();
    if (result.error) {
      toast('error', 'Google sign-in is unavailable right now. Try email and password or try again later.');
      setBusy(false);
    }
  };

  return <AdminAuthLayout title="Sign in">
    <div className="rounded-[4px] border border-border bg-surface p-[clamp(1.25rem,4vw,2rem)]">
      {issue && <p className="m-0 mb-4 rounded-[4px] border border-border p-3 text-error" role="alert">{issue === 'not_admin' ? 'This account is not authorized for administrator access.' : issue === 'email_unverified' ? 'Verify your email address before signing in.' : 'Sign-in could not be completed.'}</p>}
      {status === 'error' && <p className="m-0 mb-4 rounded-[4px] border border-border p-3 text-error" role="alert">The authentication service is unavailable. Check the Supabase configuration and try again.</p>}
      <form className="grid gap-[0.6rem] [&_label]:mt-2 [&_label]:font-mono [&_label]:text-[0.9rem] [&_input]:w-full [&_input]:min-h-11 [&_input]:rounded-[4px] [&_input]:border [&_input]:border-control-border [&_input]:bg-bg [&_input]:px-[0.7rem] [&_input]:py-[0.55rem] [&_input]:text-text [&_input]:[font:inherit]" onSubmit={submit}>
        <label htmlFor="admin-email">Email</label>
        <input className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" id="admin-email" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <label htmlFor="admin-password">Password</label>
        <input className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" id="admin-password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer mt-3 bg-accent text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] mt-4 w-full disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" disabled={busy} onClick={googleSignIn}>Continue with Google</button>
      <Link className="mt-2 inline-flex min-h-11 items-center text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" to="/admin/reset-password">Forgot password?</Link>
    </div>
  </AdminAuthLayout>;
}

export function PasswordRecoveryPage() {
  const toast = useToast();
  const { status, issue, recoverySession, sendPasswordReset, updatePassword, signOut } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recoveryParams = new URLSearchParams(location.hash.slice(1));
  const hasRecoveryLinkError = recoveryParams.has('error') || recoveryParams.has('error_code');
  const isRecoverySession = recoverySession && status === 'admin' && !hasRecoveryLinkError;

  const sendLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await sendPasswordReset(email.trim());
    if (result.error) toast('error', 'The reset link could not be sent. Please try again shortly.');
    else toast('success', 'If an administrator account uses that email, a password reset link will arrive shortly.');
    setBusy(false);
  };

  const savePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    setBusy(true);
    const result = await updatePassword(password);
    if (result.error) {
      toast('error', 'The password could not be updated. Request a new reset link and try again.');
      setBusy(false);
      return;
    }
    await signOut();
    navigate('/admin', { replace: true, state: { message: 'Password updated. Sign in with your new password.' } });
  };

  return <AdminAuthLayout title={isRecoverySession ? 'Set a new password' : 'Reset password'}>
    <div className="rounded-[4px] border border-border bg-surface p-[clamp(1.25rem,4vw,2rem)]">
      {(hasRecoveryLinkError || issue === 'not_admin') && <p className="m-0 mb-4 rounded-[4px] border border-border p-3 text-error" role="alert">This reset link is invalid or has expired. Request a new link.</p>}
      {status === 'error' && <p className="m-0 mb-4 rounded-[4px] border border-border p-3 text-error" role="alert">The authentication service is unavailable. Try again shortly.</p>}
      {error && <p className="m-0 mb-4 rounded-[4px] border border-border p-3 text-error" role="alert">{error}</p>}
      {isRecoverySession ? <form className="grid gap-[0.6rem] [&_label]:mt-2 [&_label]:font-mono [&_label]:text-[0.9rem] [&_input]:w-full [&_input]:min-h-11 [&_input]:rounded-[4px] [&_input]:border [&_input]:border-control-border [&_input]:bg-bg [&_input]:px-[0.7rem] [&_input]:py-[0.55rem] [&_input]:text-text [&_input]:[font:inherit]" onSubmit={savePassword}>
        <label htmlFor="new-password">New password</label>
        <input className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" id="new-password" type="password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        <label htmlFor="confirm-password">Confirm new password</label>
        <input className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" id="confirm-password" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
        <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer mt-3 bg-accent text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
      </form> : <form className="grid gap-[0.6rem] [&_label]:mt-2 [&_label]:font-mono [&_label]:text-[0.9rem] [&_input]:w-full [&_input]:min-h-11 [&_input]:rounded-[4px] [&_input]:border [&_input]:border-control-border [&_input]:bg-bg [&_input]:px-[0.7rem] [&_input]:py-[0.55rem] [&_input]:text-text [&_input]:[font:inherit]" onSubmit={sendLink}>
        <label htmlFor="reset-email">Email</label>
        <input className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" id="reset-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer mt-3 bg-accent text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
      </form>}
      <Link className="mt-2 inline-flex min-h-11 items-center text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" to="/admin">Back to sign in</Link>
    </div>
  </AdminAuthLayout>;
}

export function AdminCallbackPage() {
  const { status, issue } = useAdminAuth();
  const location = useLocation();
  const callbackError = new URLSearchParams(location.search).has('error');
  if (callbackError || issue === 'not_admin') {
    return <Navigate to="/admin" replace state={{ message: 'This account could not be authorized for administrator access.' }} />;
  }
  if (status === 'admin') return <Navigate to="/admin/projects" replace />;
  if (status === 'signed_out' || status === 'error') {
    return <Navigate to="/admin" replace state={{ message: 'Google sign-in could not be completed. Try again or use email and password.' }} />;
  }
  return <AdminAuthLayout title="Completing sign-in"><p className="mt-0 mb-4" role="status" aria-live="polite">Please wait…</p></AdminAuthLayout>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { status, issue, refresh } = useAdminAuth();
  if (status === 'admin') return children;
  if (status === 'signed_out') return <Navigate to="/admin" replace state={issue === 'not_admin' ? { message: 'This account is not authorized for administrator access.' } : undefined} />;
  if (status === 'error') return <AdminAuthLayout title="Access unavailable"><p className="mt-0 mb-4" role="alert">The administrator session could not be verified.</p><button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" onClick={refresh}>Try again</button></AdminAuthLayout>;
  return <AdminAuthLayout title="Checking access"><p className="mt-0 mb-4" role="status" aria-live="polite">Please wait…</p></AdminAuthLayout>;
}

export function AdminReadyPage() {
  return <Navigate to="/admin/projects" replace />;
}
