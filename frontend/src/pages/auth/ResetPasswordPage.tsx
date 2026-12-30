import { FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Scissors } from 'lucide-react';
import { authService } from '../../services/auth.service';
import { useToast } from '../../context/ToastContext';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      toast.error('Choose a stronger password', 'Use at least 8 characters, including uppercase, lowercase, and a number.');
      return;
    }
    if (password !== confirm) { toast.error('Passwords do not match'); return; }
    setSaving(true);
    try {
      await authService.resetPassword(token, password);
      toast.success('Password updated', 'Sign in using your new password.');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error('Could not reset password', (error as { message?: string }).message || 'The link may have expired. Request a new one.');
    } finally { setSaving(false); }
  };
  return <main className="flex min-h-screen items-center justify-center bg-stone-50 p-4"><section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-9">
    <Link to="/" className="mb-8 inline-flex items-center gap-2 text-lg font-semibold text-stone-900"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-800 text-white"><Scissors className="h-4 w-4" /></span>SalonCraft</Link>
    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">Account recovery</p><h1 className="text-2xl font-semibold tracking-tight text-stone-950">Choose a new password</h1>
    {!token ? <p className="mt-3 text-sm text-rose-700">This reset link is missing its token. Request a new link to continue.</p> : <form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-sm font-medium text-stone-700">New password<input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10" autoComplete="new-password" /></label><p className="-mt-2 text-xs text-stone-400">Use at least 8 characters, one uppercase letter, and one number.</p><label className="block text-sm font-medium text-stone-700">Confirm new password<input type="password" required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)} className="mt-2 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10" autoComplete="new-password" /></label><button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-800 py-3 text-sm font-semibold text-white hover:bg-violet-900 disabled:opacity-60">{saving ? <><Loader2 className="h-4 w-4 animate-spin" />Saving…</> : 'Update password'}</button></form>}
    <Link to={token ? '/login' : '/forgot-password'} className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-stone-900"><ArrowLeft className="h-4 w-4" />{token ? 'Back to sign in' : 'Request a new reset link'}</Link>
  </section></main>;
}
