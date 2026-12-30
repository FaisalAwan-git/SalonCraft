import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Mail, Scissors } from 'lucide-react';
import { authService } from '../../services/auth.service';
import { useToast } from '../../context/ToastContext';

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch (error) {
      toast.error('Could not send reset email', (error as { message?: string }).message || 'Please try again.');
    } finally { setSending(false); }
  };
  return <main className="flex min-h-screen items-center justify-center bg-stone-50 p-4">
    <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-9">
      <Link to="/" className="mb-8 inline-flex items-center gap-2 text-lg font-semibold text-stone-900"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-800 text-white"><Scissors className="h-4 w-4" /></span>SalonCraft</Link>
      {sent ? <><h1 className="mt-2 text-2xl font-semibold text-stone-950">Check your inbox</h1><p className="mt-3 text-sm leading-6 text-stone-500">If an account exists for that address, reset instructions have been sent. The link expires in 30 minutes.</p></> : <>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">Account recovery</p><h1 className="text-2xl font-semibold tracking-tight text-stone-950">Reset your password</h1><p className="mt-2 text-sm leading-6 text-stone-500">Enter the email linked to your account and we’ll send you a secure reset link.</p>
        <form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-sm font-medium text-stone-700">Email address<div className="relative mt-2"><Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" /><input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full rounded-xl border border-stone-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10" placeholder="you@example.com" /></div></label><button disabled={sending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-800 py-3 text-sm font-semibold text-white hover:bg-violet-900 disabled:opacity-60">{sending ? <><Loader2 className="h-4 w-4 animate-spin" />Sending…</> : 'Send reset link'}</button></form>
      </>}
      <Link to="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-stone-900"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>
    </section>
  </main>;
}
