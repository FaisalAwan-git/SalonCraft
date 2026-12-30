import { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, DollarSign, Calendar, Users, Award,
  ArrowUpRight, ArrowDownRight, RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { analyticsApi, salonApi } from '../../services/api.service';
import type { Salon } from '../../types';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [salons, setSalons] = useState<Salon[]>([]);
  const [selectedSalonId, setSelectedSalonId] = useState('');
  const [salonsLoaded, setSalonsLoaded] = useState(false);

  const [timeRange, setTimeRange] = useState<number>(30); // 7, 30, 90
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [revenueChart, setRevenueChart] = useState<any[]>([]);
  const [topServices, setTopServices] = useState<any[]>([]);
  const [staffPerformance, setStaffPerformance] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    salonApi.getMySalons()
      .then(({ data }) => {
        if (!active) return;
        const ownedSalons = data.data as Salon[];
        setSalons(ownedSalons);
        setSelectedSalonId((current) => current || (ownedSalons.some((salon) => salon.id === user?.salonId)
          ? user!.salonId!
          : ownedSalons[0]?.id || ''));
      })
      .catch(() => showToast('error', 'Failed to load your salons'))
      .finally(() => { if (active) setSalonsLoaded(true); });
    return () => { active = false; };
  }, [user?.salonId, showToast]);

  const loadAnalytics = useCallback(async () => {
    if (!selectedSalonId) {
      setLoading(false);
      return;
    }
    setRefreshing(true);
    try {
      const [dashRes, revRes, topRes, staffRes] = await Promise.all([
        analyticsApi.getDashboard(selectedSalonId, timeRange),
        analyticsApi.getRevenueChart(selectedSalonId, timeRange),
        analyticsApi.getTopServices(selectedSalonId, 5, timeRange),
        analyticsApi.getStaffPerformance(selectedSalonId, timeRange)
      ]);

      setDashboardData(dashRes.data.data);
      setRevenueChart(revRes.data.data || []);
      setTopServices(topRes.data.data || []);
      setStaffPerformance(staffRes.data.data || []);
      setLastUpdated(new Date());
    } catch {
      showToast('error', 'Failed to load some analytics metrics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSalonId, timeRange, showToast]);

  useEffect(() => {
    if (!salonsLoaded) return;
    if (!selectedSalonId) { setLoading(false); return; }
    setDashboardData(null);
    setRevenueChart([]);
    setTopServices([]);
    setStaffPerformance([]);
    setLoading(true);
    void loadAnalytics();
  }, [loadAnalytics, salonsLoaded, selectedSalonId]);

  useEffect(() => {
    if (!salonsLoaded || !selectedSalonId) return;
    const refreshIfVisible = () => { if (document.visibilityState === 'visible') void loadAnalytics(); };
    const timer = window.setInterval(refreshIfVisible, 30_000);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [loadAnalytics, salonsLoaded, selectedSalonId]);

  const stats = dashboardData?.stats || {};
  const displayRevenueChart = revenueChart;
  const displayTopServices = topServices as any[];
  const displayStaffPerformance = staffPerformance as any[];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Business Analytics & Intelligence</h1>
          <p className="text-gray-500 mt-1">Real-time revenue metrics, staff performance, and service sales</p>
        </div>

        <div className="flex items-center gap-3">
          {salons.length > 1 && (
            <select
              value={selectedSalonId}
              onChange={e => setSelectedSalonId(e.target.value)}
              aria-label="Choose salon for analytics"
              className="max-w-56 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm"
            >
              {salons.map(salon => <option key={salon.id} value={salon.id}>{salon.name}</option>)}
            </select>
          )}
          <div className="flex bg-white rounded-xl border border-gray-200 p-1 shadow-sm">
            {[
              { label: '7 Days', val: 7 },
              { label: '30 Days', val: 30 },
              { label: '90 Days', val: 90 },
            ].map(r => (
              <button
                key={r.val}
                onClick={() => setTimeRange(r.val)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  timeRange === r.val
                    ? 'bg-purple-700 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => void loadAnalytics()}
            title="Refresh Data"
            className="p-2.5 rounded-xl border border-gray-200 bg-white text-gray-600 hover:text-purple-700 hover:bg-purple-50 transition-colors shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-purple-700' : ''}`} />
          </button>
        </div>
      </div>

      <div className="-mt-6 flex items-center justify-between text-xs text-gray-400">
        <span>{salons.find(salon => salon.id === selectedSalonId)?.name || 'Your salon'} · Last {timeRange} days</span>
        <span>{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Waiting for live data'} · Auto-refreshes every 30 seconds</span>
      </div>

      {!salonsLoaded || loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500">Loading salon analytics…</div>
      ) : salons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center text-gray-500">Create a salon to view its analytics.</div>
      ) : (
      <>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Gross Revenue</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-700">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-gray-900">
              PKR {Number(stats.totalRevenue || 0).toLocaleString('en-PK')}
            </h3>
            <div className={`flex items-center gap-1.5 mt-2 text-xs font-medium ${Number(stats.revenueGrowth || 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {Number(stats.revenueGrowth || 0) >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              <span>{Number(stats.revenueGrowth || 0)}% vs previous {timeRange} days</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Appointments</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-gray-900">
              {Number(stats.totalAppointments || 0).toLocaleString('en-PK')}
            </h3>
            <div className={`flex items-center gap-1.5 mt-2 text-xs font-medium ${Number(stats.appointmentGrowth || 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {Number(stats.appointmentGrowth || 0) >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              <span>{Number(stats.appointmentGrowth || 0)}% vs previous {timeRange} days</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Staff Commission</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-gray-900">
              PKR {Number(stats.totalCommissions || 0).toLocaleString('en-PK')}
            </h3>
            <div className="flex items-center gap-1.5 mt-2 text-xs font-medium text-purple-600">
              <span>Commissions recorded in {timeRange} days</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Salon Share</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-emerald-700">
              PKR {Number(stats.totalSalonRevenue ?? (Number(stats.totalRevenue || 0) - Number(stats.totalCommissions || 0))).toLocaleString('en-PK')}
            </h3>
            <div className="flex items-center gap-1.5 mt-2 text-xs font-medium text-gray-500">
              <span>Retained salon share</span>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue & Commission Trend Chart */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Revenue & Commission Timeline</h2>
            <p className="text-sm text-gray-500">Track gross sales alongside staff commission distributions</p>
          </div>
          <div className="flex items-center gap-4 mt-2 sm:mt-0 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-purple-700" />
              <span>Gross Sales (PKR)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <span>Staff Commissions (PKR)</span>
            </div>
          </div>
        </div>

        {revenueChart.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-sm text-gray-400">No revenue recorded for this salon in the selected period.</div>
        ) : <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={displayRevenueChart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorCommissions" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
              <XAxis dataKey="date" stroke="#9CA3AF" fontSize={12} tickLine={false} />
              <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₨${(v/1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(val: any) => [`PKR ${Number(val).toLocaleString('en-PK')}`, '']}
                contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#7C3AED" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
              <Area type="monotone" dataKey="commissions" name="Commissions" stroke="#F59E0B" strokeWidth={2} fillOpacity={1} fill="url(#colorCommissions)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>}
      </div>

      {/* Grid: Top Services & Staff Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Services */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Top Performing Services</h2>
              <p className="text-sm text-gray-500">Completed bookings and sales in the last {timeRange} days</p>
            </div>
            <Award className="w-5 h-5 text-purple-600" />
          </div>

          <div className="space-y-4">
            {displayTopServices.length === 0 && <p className="py-10 text-center text-sm text-gray-400">No completed service bookings in this period.</p>}
            {displayTopServices.map((svc, i) => (
              <div key={svc.service?.id || i} className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50/70 border border-gray-100 hover:bg-purple-50/40 transition-colors">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center">
                    #{i + 1}
                  </span>
                  <div>
                    <h4 className="font-semibold text-gray-900 text-sm">{svc.service?.name || 'Service'}</h4>
                    <p className="text-xs text-gray-500">{svc.bookingCount} completed appointments</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-purple-700 text-sm">
                    PKR {Number(svc.totalRevenue || 0).toLocaleString('en-PK')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Staff Production & Commissions */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Staff Contribution & Split</h2>
              <p className="text-sm text-gray-500">Service production vs calculated commission</p>
            </div>
            <Users className="w-5 h-5 text-amber-600" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {displayStaffPerformance.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-gray-400">No staff performance data for this period.</div>
              ) : <BarChart data={displayStaffPerformance} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} tickLine={false} interval={0} angle={-15} textAnchor="end" />
                <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₨${(v/1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(val: any) => [`PKR ${Number(val).toLocaleString('en-PK')}`, '']}
                  contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E5E7EB' }}
                />
                <Bar dataKey="totalRevenue" name="Revenue Produced" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                <Bar dataKey="totalCommission" name="Commission Earned" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>}
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
