import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar, Users, TrendingUp, DollarSign,
  Scissors, ChevronRight, Plus,
  CheckCircle, Clock, XCircle, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { analyticsApi, salonApi } from '../../services/api.service';
import { Salon } from '../../types';

interface DashboardStats {
  totalRevenue: number;
  totalAppointments: number;
  completedAppointments: number;
  pendingAppointments: number;
  cancelledAppointments: number;
  totalCustomers: number;
  activeStaff: number;
  totalCommissions: number;
  totalSalonRevenue: number;
  revenueGrowth: number;
  appointmentGrowth: number;
}

interface RevenuePoint {
  date: string;
  revenue: number;
  commissions: number;
  appointments: number;
}

function StatCard({ title, value, icon: Icon, trend, trendLabel, color }: {
  title: string; value: string; icon: React.ElementType;
  trend?: number; trendLabel?: string; color: string;
}) {
  const isPositive = (trend ?? 0) >= 0;
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
        {trend !== undefined && (
          <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
            {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-gray-900 mb-1">{value}</p>
      <p className="text-sm text-gray-500">{title}</p>
      {trendLabel && <p className="text-xs text-gray-400 mt-1">{trendLabel}</p>}
    </div>
  );
}

export function OwnerDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [salon, setSalon] = useState<Salon | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [revenueChart, setRevenueChart] = useState<RevenuePoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const salonsRes = await salonApi.getMySalons();
        const mySalons = salonsRes.data.data as Salon[];
        if (!mySalons || mySalons.length === 0) {
          setLoading(false);
          return;
        }
        const primarySalon = mySalons[0];
        setSalon(primarySalon);

        const [dashRes, chartRes] = await Promise.all([
          analyticsApi.getDashboard(primarySalon.id),
          analyticsApi.getRevenueChart(primarySalon.id, 30),
        ]);

        const dashData = dashRes.data.data as { stats: DashboardStats };
        setStats(dashData.stats);
        setRevenueChart((chartRes.data.data as RevenuePoint[]) || []);
      } catch (err) {
        const e = err as { message?: string };
        toast.error('Failed to load dashboard', e.message);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [toast]);

  const formatPKR = (n: number) => `PKR ${n.toLocaleString('en-PK')}`;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-700 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-stone-50 p-5 sm:p-8">
      <main className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-gray-900">
              {salon ? salon.name : 'Dashboard'}
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Welcome back, {user?.firstName}! Here's your business overview.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!salon ? (
              <Link to="/owner/create-salon"
                className="flex items-center gap-2 bg-purple-800 hover:bg-purple-900 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors">
                <Plus className="w-4 h-4" /> Create Salon
              </Link>
            ) : (
              <Link to="/appointments"
                className="flex items-center gap-2 bg-purple-800 hover:bg-purple-900 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors">
                <Plus className="w-4 h-4" /> View Appointments
              </Link>
            )}
          </div>
        </div>

        {!salon ? (
          /* No salon yet — onboarding prompt */
          <div className="bg-white rounded-2xl border border-purple-100 p-12 text-center">
            <div className="w-20 h-20 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Scissors className="w-10 h-10 text-white" />
            </div>
            <h2 className="font-display text-2xl font-bold text-gray-900 mb-3">Set Up Your Salon</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              You haven't created a salon yet. Create your salon profile to start accepting bookings and managing staff.
            </p>
            <Link to="/owner/create-salon"
              className="inline-flex items-center gap-2 bg-purple-800 hover:bg-purple-900 text-white font-semibold px-8 py-3 rounded-xl transition-colors">
              <Plus className="w-5 h-5" /> Create My Salon
            </Link>
          </div>
        ) : stats ? (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
              <StatCard
                title="Total Revenue (30d)" icon={DollarSign}
                value={formatPKR(stats.totalRevenue)}
                trend={stats.revenueGrowth} trendLabel="vs previous 30 days"
                color="text-purple-600 bg-purple-100"
              />
              <StatCard
                title="Appointments (30d)" icon={Calendar}
                value={stats.totalAppointments.toString()}
                trend={stats.appointmentGrowth} trendLabel="vs previous 30 days"
                color="text-blue-600 bg-blue-100"
              />
              <StatCard
                title="Total Commissions (30d)" icon={TrendingUp}
                value={formatPKR(stats.totalCommissions)}
                color="text-amber-600 bg-amber-100"
              />
              <StatCard
                title="Active Staff" icon={Users}
                value={stats.activeStaff.toString()}
                color="text-emerald-600 bg-emerald-100"
              />
            </div>

            {/* Secondary Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{stats.completedAppointments}</p>
                  <p className="text-sm text-gray-500">Completed</p>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{stats.pendingAppointments}</p>
                  <p className="text-sm text-gray-500">Pending / Upcoming</p>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{stats.cancelledAppointments}</p>
                  <p className="text-sm text-gray-500">Cancelled</p>
                </div>
              </div>
            </div>

            {/* Revenue Chart */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm mb-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-semibold text-gray-900 text-lg">Revenue Overview</h2>
                  <p className="text-sm text-gray-500">Last 30 days</p>
                </div>
                <Link to="/analytics"
                  className="flex items-center gap-1 text-sm text-purple-700 font-medium hover:text-purple-900">
                  Full Report <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              {revenueChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={revenueChart} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6B21A8" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#6B21A8" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorCommissions" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D97706" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(value: number) => [`PKR ${value.toLocaleString()}`, '']} />
                    <Legend />
                    <Area type="monotone" dataKey="revenue"     stroke="#6B21A8" fill="url(#colorRevenue)"     strokeWidth={2} name="Revenue" />
                    <Area type="monotone" dataKey="commissions" stroke="#D97706" fill="url(#colorCommissions)" strokeWidth={2} name="Commissions" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
                  No revenue data yet. Start accepting appointments to see your chart.
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Manage Appointments', path: '/appointments', icon: Calendar, color: 'border-purple-200 hover:bg-purple-50' },
                { label: 'Staff Management',    path: '/staff',        icon: Users,    color: 'border-blue-200 hover:bg-blue-50' },
                { label: 'Service Catalogue',   path: '/services',     icon: Scissors, color: 'border-amber-200 hover:bg-amber-50' },
                { label: 'Commission Reports',  path: '/commissions',  icon: TrendingUp, color: 'border-emerald-200 hover:bg-emerald-50' },
              ].map((action) => (
                <Link key={action.path} to={action.path}
                  className={`bg-white rounded-2xl border p-5 flex items-center gap-3 transition-colors ${action.color}`}>
                  <action.icon className="w-5 h-5 text-gray-600 flex-shrink-0" />
                  <span className="text-sm font-medium text-gray-700">{action.label}</span>
                  <ChevronRight className="w-4 h-4 text-gray-400 ml-auto" />
                </Link>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-16 text-gray-500">Could not load dashboard data.</div>
        )}
      </main>
    </div>
  );
}

export default OwnerDashboard;
