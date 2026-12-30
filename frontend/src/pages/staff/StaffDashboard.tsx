import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Clock3, DollarSign, RefreshCw, Scissors, UserRound } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { staffApi } from '../../services/api.service';

interface StaffAppointment {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  totalAmount: number | string;
  service?: { name: string };
  appointmentServices?: Array<{ name: string }>;
  customer?: { firstName: string; lastName: string; phone?: string | null };
}

interface StaffCommission {
  id: string;
  status: 'PENDING' | 'APPROVED' | 'PAID';
  commissionAmount: number | string;
  serviceAmount: number | string;
  calculatedAt: string;
  appointment: {
    service?: { name: string };
    appointmentServices?: Array<{ name: string }>;
    customer?: { firstName: string; lastName: string };
  };
}

interface DashboardData {
  profile: {
    staffRole: string;
    bio?: string | null;
    user: { firstName: string; lastName: string; email: string; phone?: string | null };
    salon: { name: string };
  };
  upcomingAppointments: StaffAppointment[];
  upcomingAppointmentCount: number;
  completedAppointmentCount: number;
  commissionSummary: Record<'pending' | 'approved' | 'paid', { total: number; count: number }>;
  commissionRecords: StaffCommission[];
}

const money = (value: number | string) => `PKR ${Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
const statusClass: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700',
  CONFIRMED: 'bg-blue-50 text-blue-700',
  IN_PROGRESS: 'bg-purple-50 text-purple-700',
  COMPLETED: 'bg-emerald-50 text-emerald-700',
  CANCELLED: 'bg-red-50 text-red-700',
  NO_SHOW: 'bg-gray-100 text-gray-600',
};

export default function StaffDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    if (!user?.salonId) {
      setLoadError('Your staff account is not linked to a salon. Ask the salon owner to check your staff profile.');
      setLoading(false);
      return;
    }
    setLoadError('');
    try {
      const response = await staffApi.getMyDashboard(user.salonId);
      const data = response.data.data as Partial<Omit<DashboardData, 'profile'>> & {
        profile?: Partial<DashboardData['profile']>;
        pendingCommissions?: { total?: number; count?: number };
      };
      if (!data?.profile) throw new Error('Your staff profile could not be found. Ask the salon owner to check your staff access.');
      const pending = data.pendingCommissions || { total: 0, count: 0 };
      setDashboard({
        profile: {
          staffRole: data.profile.staffRole || 'STAFF',
          bio: data.profile.bio,
          user: data.profile.user || {
            firstName: user?.firstName || 'Staff',
            lastName: user?.lastName || '',
            email: user?.email || '',
            phone: user?.phone,
          },
          salon: data.profile.salon || { name: 'Your salon' },
        },
        upcomingAppointments: data.upcomingAppointments || [],
        upcomingAppointmentCount: data.upcomingAppointmentCount ?? data.upcomingAppointments?.length ?? 0,
        completedAppointmentCount: data.completedAppointmentCount ?? 0,
        commissionSummary: data.commissionSummary || {
          pending: { total: pending.total || 0, count: pending.count || 0 },
          approved: { total: 0, count: 0 },
          paid: { total: 0, count: 0 },
        },
        commissionRecords: data.commissionRecords || [],
      });
    } catch (error) {
      const apiError = error as { response?: { data?: { message?: string } }; message?: string };
      const message = apiError.response?.data?.message || apiError.message || 'Please try again.';
      setLoadError(message);
      toast.error('Could not load staff dashboard', message);
    } finally {
      setLoading(false);
    }
  }, [user?.salonId, toast]);

  useEffect(() => { void load(); }, [load]);

  if (loading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-sm text-gray-500">Loading your dashboard…</div>;
  }

  if (!dashboard) {
    return (
      <div className="mx-auto max-w-4xl p-6 sm:p-10">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <p>{loadError || 'Your staff profile is not linked to an active salon. Ask your salon owner to check your staff access.'}</p>
          {user?.salonId && <button onClick={() => { setLoading(true); void load(); }} className="mt-4 rounded-lg bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800">Try again</button>}
        </div>
      </div>
    );
  }

  const { profile, commissionSummary } = dashboard;
  const cards = [
    { label: 'Appointments this week', value: dashboard.upcomingAppointmentCount, icon: CalendarDays, color: 'bg-blue-50 text-blue-700' },
    { label: 'Completed appointments', value: dashboard.completedAppointmentCount, icon: Scissors, color: 'bg-purple-50 text-purple-700' },
    { label: 'Pending commission', value: money(commissionSummary.pending.total), icon: Clock3, color: 'bg-amber-50 text-amber-700' },
    { label: 'Paid commission', value: money(commissionSummary.paid.total), icon: DollarSign, color: 'bg-emerald-50 text-emerald-700' },
  ];

  return (
    <div className="min-h-full bg-gray-50 p-5 sm:p-8">
      <main className="mx-auto max-w-7xl space-y-7">
        <section className="flex flex-col gap-5 rounded-2xl bg-gradient-to-r from-purple-900 to-violet-700 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="text-sm text-purple-200">{profile.salon.name} · Staff workspace</p>
            <h1 className="mt-1 text-3xl font-bold">Welcome, {profile.user.firstName}</h1>
            <p className="mt-2 text-sm text-purple-100">Your schedule and commission overview.</p>
          </div>
          <button onClick={() => { setLoading(true); void load(); }} className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 sm:self-auto">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(card => (
            <article key={card.label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}><card.icon className="h-5 w-5" /></div>
              <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              <p className="mt-1 text-sm text-gray-500">{card.label}</p>
            </article>
          ))}
        </section>

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <article className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm xl:col-span-2">
            <header className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div><h2 className="font-bold text-gray-900">Upcoming appointments</h2><p className="mt-1 text-xs text-gray-500">Your next 7 days</p></div>
              <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">{dashboard.upcomingAppointmentCount}</span>
            </header>
            {dashboard.upcomingAppointments.length === 0 ? (
              <div className="p-10 text-center text-sm text-gray-500">No upcoming appointments this week.</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {dashboard.upcomingAppointments.map(appointment => (
                  <div key={appointment.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700"><CalendarDays className="h-5 w-5" /></div>
                      <div>
                        <p className="font-semibold text-gray-900">{appointment.appointmentServices?.map(service => service.name).join(', ') || appointment.service?.name}</p>
                        <p className="mt-1 text-sm text-gray-500">{appointment.customer?.firstName} {appointment.customer?.lastName}</p>
                        <p className="mt-1 text-xs text-gray-500">{format(parseISO(appointment.startTime), 'EEE, MMM d')} · {format(parseISO(appointment.startTime), 'h:mm a')}–{format(parseISO(appointment.endTime), 'h:mm a')}</p>
                      </div>
                    </div>
                    <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[appointment.status] || 'bg-gray-100 text-gray-600'}`}>{appointment.status.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-purple-100 text-purple-700"><UserRound className="h-5 w-5" /></div>
              <div><h2 className="font-bold text-gray-900">Staff profile</h2><p className="text-xs text-gray-500">{profile.staffRole.replace('_', ' ')}</p></div>
            </div>
            <dl className="space-y-3 border-t border-gray-100 pt-4 text-sm">
              <div><dt className="text-xs text-gray-400">Email</dt><dd className="break-all font-medium text-gray-800">{profile.user.email}</dd></div>
              <div><dt className="text-xs text-gray-400">Phone</dt><dd className="font-medium text-gray-800">{profile.user.phone || 'Not added'}</dd></div>
              {profile.bio && <div><dt className="text-xs text-gray-400">About</dt><dd className="text-gray-700">{profile.bio}</dd></div>}
            </dl>
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4">
              <div className="rounded-xl bg-amber-50 p-3"><p className="text-xs text-amber-700">Approved</p><p className="mt-1 font-bold text-amber-900">{money(commissionSummary.approved.total)}</p></div>
              <div className="rounded-xl bg-emerald-50 p-3"><p className="text-xs text-emerald-700">Paid</p><p className="mt-1 font-bold text-emerald-900">{money(commissionSummary.paid.total)}</p></div>
            </div>
          </article>
        </section>

        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <header className="border-b border-gray-100 px-5 py-4"><h2 className="font-bold text-gray-900">Recent commissions</h2><p className="mt-1 text-xs text-gray-500">Your latest calculated earnings</p></header>
          {dashboard.commissionRecords.length === 0 ? (
            <div className="p-10 text-center text-sm text-gray-500">No commission records yet. Completed appointments appear here once commissions are calculated.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {dashboard.commissionRecords.map(record => (
                <div key={record.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{record.appointment.appointmentServices?.map(service => service.name).join(', ') || record.appointment.service?.name}</p>
                    <p className="mt-1 text-xs text-gray-500">{record.appointment.customer?.firstName} {record.appointment.customer?.lastName} · {format(parseISO(record.calculatedAt), 'MMM d, yyyy')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[record.status]}`}>{record.status}</span>
                    <span className="font-bold text-gray-900">{money(record.commissionAmount)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
