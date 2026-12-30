import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Loader2, Scissors } from 'lucide-react';
import { salonApi } from '../../services/api.service';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function CreateSalonPage() {
  const { user, dispatch } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', phone: user?.phone || '', email: user?.email || '', address: '', city: '' });
  const change = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await salonApi.create({
        ...form,
        phone: form.phone || undefined,
        email: form.email || undefined,
        description: form.description || undefined,
        address: form.address || undefined,
        city: form.city || undefined,
      });
      dispatch({ type: 'UPDATE_USER', payload: { ...user!, salonId: response.data.data.id } });
      toast.success('Salon created', 'Your salon workspace is ready.');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error('Could not create salon', (error as { message?: string })?.message || 'Please review the details and try again.');
    } finally { setSaving(false); }
  };

  const inputClass = 'w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10';
  return <div className="min-h-full bg-stone-50 px-4 py-10 sm:px-8">
    <div className="mx-auto max-w-2xl">
      <Link to="/dashboard" className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-stone-900"><ArrowLeft className="h-4 w-4" /> Back to dashboard</Link>
      <div className="mb-6 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-700 text-white"><Scissors className="h-5 w-5" /></div>
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">SalonCraft for owners</p><h1 className="text-3xl font-semibold tracking-tight text-stone-950">Create your salon</h1></div>
      </div>
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-9">
        <div className="mb-7 flex items-start gap-3"><Building2 className="mt-1 h-5 w-5 text-violet-700" /><p className="text-sm leading-6 text-stone-500">Add the details customers need to find and contact your business. New salons start with daily hours from 10:00 AM to 10:00 PM. Booking slots also follow each staff member’s schedule.</p></div>
        <form onSubmit={submit} className="space-y-5">
          <label className="block text-sm font-medium text-stone-700">Salon name <span className="text-rose-600">*</span><input required minLength={2} maxLength={100} value={form.name} onChange={change('name')} placeholder="e.g. The Studio Salon" className={`${inputClass} mt-2`} /></label>
          <label className="block text-sm font-medium text-stone-700">About your salon<textarea maxLength={1000} rows={4} value={form.description} onChange={change('description')} placeholder="Describe your services and what makes your salon special" className={`${inputClass} mt-2 resize-y`} /></label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-medium text-stone-700">Phone<input type="tel" value={form.phone} onChange={change('phone')} placeholder="+92 300 1234567" className={`${inputClass} mt-2`} /></label>
            <label className="block text-sm font-medium text-stone-700">Business email<input type="email" value={form.email} onChange={change('email')} placeholder="hello@your-salon.com" className={`${inputClass} mt-2`} /></label>
          </div>
          <label className="block text-sm font-medium text-stone-700">Street address<input value={form.address} onChange={change('address')} placeholder="Street, area, and building" className={`${inputClass} mt-2`} /></label>
          <label className="block text-sm font-medium text-stone-700">City<input value={form.city} onChange={change('city')} placeholder="Lahore" className={`${inputClass} mt-2`} /></label>
          <button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:opacity-60">{saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating your salon…</> : 'Create salon'}</button>
        </form>
      </div>
    </div>
  </div>;
}
