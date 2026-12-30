import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Clock, CheckCircle, XCircle, Scissors, LogOut, User, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { appointmentsApi } from '../../services/api.service';
import { Appointment } from '../../types';
import { AiChatWidget } from '../../components/ai/AiChatWidget';
import { format, parseISO } from 'date-fns';

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  PENDING:     { label: 'Pending',    color: 'bg-amber-100 text-amber-800',   icon: Clock },
  CONFIRMED:   { label: 'Confirmed',  color: 'bg-blue-100 text-blue-800',     icon: CheckCircle },
  IN_PROGRESS: { label: 'In Progress',color: 'bg-purple-100 text-purple-800', icon: Scissors },
  COMPLETED:   { label: 'Completed',  color: 'bg-emerald-100 text-emerald-800', icon: CheckCircle },
  CANCELLED:   { label: 'Cancelled',  color: 'bg-red-100 text-red-800',       icon: XCircle },
  NO_SHOW:     { label: 'No Show',    color: 'bg-gray-100 text-gray-800',     icon: XCircle },
};

export function CustomerDashboard() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'history'>('upcoming');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await appointmentsApi.getMy({ status: activeTab === 'upcoming' ? 'UPCOMING' : 'HISTORY' });
        const list = (res.data as any)?.data?.items || (Array.isArray((res.data as any)?.data) ? (res.data as any).data : []);
        setAppointments(list);
      } catch (err) {
        const e = err as { message?: string };
        toast.error('Failed to load appointments', e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [activeTab, toast]);

  const handleCancel = async (appointmentId: string) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      await appointmentsApi.cancel(appointmentId, 'Cancelled by customer');
      setAppointments((prev) => prev.filter((a) => a.id !== appointmentId));
      toast.success('Appointment cancelled');
    } catch (err) {
      const e = err as { message?: string };
      toast.error('Failed to cancel', e.message);
    }
  };

  const handleLogout = async () => { await logout(); navigate('/login'); };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Nav */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                <Scissors className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-bold text-lg text-gray-900">SalonCraft</span>
            </Link>
            <div className="flex items-center gap-3">
              <Link to="/salons" className="text-sm font-medium text-gray-600 hover:text-purple-700">Browse Salons</Link>
              <button className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 relative">
                <Bell className="w-5 h-5 text-gray-600" />
              </button>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                  <span className="text-xs font-bold text-purple-700">{user?.firstName?.[0]}{user?.lastName?.[0]}</span>
                </div>
                <span className="text-sm font-medium text-gray-700 hidden sm:block">{user?.firstName}</span>
              </div>
              <button onClick={handleLogout} className="p-2 text-gray-500 hover:text-red-600 transition-colors">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <div className="mb-8 bg-gradient-to-r from-purple-800 to-violet-700 rounded-2xl p-8 text-white">
          <h1 className="font-display text-3xl font-bold mb-2">Hello, {user?.firstName}! 👋</h1>
          <p className="text-purple-100 mb-6">Ready for your next salon experience?</p>
          <Link to="/salons" className="inline-flex items-center gap-2 bg-white text-purple-900 font-semibold px-6 py-3 rounded-xl hover:bg-purple-50 transition-colors">
            <Calendar className="w-4 h-4" /> Book New Appointment
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Appointments */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Tabs */}
              <div className="flex border-b border-gray-100">
                {(['upcoming', 'history'] as const).map((tab) => (
                  <button key={tab} onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-4 text-sm font-medium transition-colors ${
                      activeTab === tab ? 'text-purple-800 border-b-2 border-purple-800' : 'text-gray-500 hover:text-gray-700'
                    }`}>
                    {tab === 'upcoming' ? 'Upcoming Appointments' : 'History'}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-700 rounded-full animate-spin"></div>
                </div>
              ) : appointments.length === 0 ? (
                <div className="text-center py-16 px-4">
                  <Calendar className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                  <p className="font-semibold text-gray-700 mb-2">{activeTab === 'upcoming' ? 'No upcoming appointments' : 'No appointment history yet'}</p>
                  <p className="text-sm text-gray-500 mb-6">Browse salons and book your next appointment.</p>
                  <Link to="/salons" className="inline-flex items-center gap-2 bg-purple-800 text-white font-semibold px-5 py-2.5 rounded-xl text-sm hover:bg-purple-900 transition-colors">
                    Browse Salons
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {appointments.map((appt) => {
                    const cfg = statusConfig[appt.status] || statusConfig['PENDING'];
                    const StatusIcon = cfg.icon;
                    return (
                      <div key={appt.id} className="p-5 hover:bg-gray-50 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold text-gray-900">{appt.appointmentServices?.map(item => item.name).join(', ') || appt.service?.name}</p>
                              <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${cfg.color}`}>
                                <StatusIcon className="w-3 h-3" /> {cfg.label}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600">{appt.salon?.name}</p>
                            <p className="text-sm text-gray-500 mt-1">
                              {format(parseISO(appt.startTime), 'EEEE, d MMM yyyy')} • {format(parseISO(appt.startTime), 'h:mm a')}
                            </p>
                            <p className="text-sm text-gray-500">
                              Staff: {appt.staff?.user?.firstName} {appt.staff?.user?.lastName}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="font-bold text-gray-900">PKR {Number(appt.totalAmount).toLocaleString()}</p>
                            {['PENDING', 'CONFIRMED'].includes(appt.status) && (
                              <button onClick={() => handleCancel(appt.id)}
                                className="mt-2 text-xs text-red-600 hover:text-red-800 font-medium">
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar — AI Chat + Profile */}
          <div className="space-y-6">
            {/* Profile card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                  <span className="font-bold text-purple-700">{user?.firstName?.[0]}{user?.lastName?.[0]}</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{user?.firstName} {user?.lastName}</p>
                  <p className="text-sm text-gray-500">{user?.email}</p>
                </div>
              </div>
              <Link to="/profile" className="flex items-center gap-2 text-sm text-purple-700 font-medium hover:text-purple-900">
                <User className="w-4 h-4" /> Edit Profile
              </Link>
            </div>

            {/* Inline AI Chat */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">AI Beauty Assistant</h3>
              <div style={{ height: '400px' }}>
                <AiChatWidget />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating AI button on mobile */}
      <div className="lg:hidden">
        <AiChatWidget isFloating />
      </div>
    </div>
  );
}

export default CustomerDashboard;
