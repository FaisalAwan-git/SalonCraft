import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Search, Clock, User, CheckCircle, XCircle, AlertCircle, Eye } from 'lucide-react';
import { appointmentsApi } from '../../services/api.service';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';
import type { Appointment } from '../../types';

const STATUS_COLORS: Record<string, string> = {
  PENDING:   'bg-yellow-50 text-yellow-700 border-yellow-200',
  CONFIRMED: 'bg-blue-50 text-blue-700 border-blue-200',
  COMPLETED: 'bg-green-50 text-green-700 border-green-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  NO_SHOW:   'bg-gray-100 text-gray-600 border-gray-200',
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  PENDING:   <Clock className="w-3.5 h-3.5" />,
  CONFIRMED: <CheckCircle className="w-3.5 h-3.5" />,
  COMPLETED: <CheckCircle className="w-3.5 h-3.5" />,
  CANCELLED: <XCircle className="w-3.5 h-3.5" />,
  NO_SHOW:   <AlertCircle className="w-3.5 h-3.5" />,
};

export default function AppointmentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const salonId = user?.salonId || '';

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  const loadAppointments = useCallback(async () => {
    if (!salonId) return;
    setLoading(true);
    try {
      const params: Record<string, any> = { page, limit: 15 };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (dateFilter) params.date = dateFilter;

      const res = await appointmentsApi.list(salonId, params);
      setAppointments(res.data.data?.items || []);
      setTotalPages(res.data.data?.pagination?.totalPages || 1);
    } catch {
      showToast('error', 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }, [salonId, statusFilter, dateFilter, page]);

  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  const handleStatusUpdate = async (appointmentId: string, newStatus: string) => {
    setUpdating(appointmentId);
    try {
      await appointmentsApi.updateStatus(salonId, appointmentId, newStatus as any);
      showToast('success', `Appointment marked as ${newStatus.toLowerCase()}`);
      loadAppointments();
      setSelected(null);
    } catch (err: any) {
      showToast('error', err?.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const filteredAppts = appointments.filter(a => {
    if (!search) return true;
    const name = `${a.customer?.firstName} ${a.customer?.lastName}`.toLowerCase();
    const service = a.service?.name?.toLowerCase() || '';
    return name.includes(search.toLowerCase()) || service.includes(search.toLowerCase());
  });

  const statCounts = appointments.reduce<Record<string, number>>((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Appointments</h1>
        <p className="text-gray-500 mt-1">Manage and track all bookings</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'All', key: 'ALL', count: appointments.length, color: 'text-gray-700' },
          { label: 'Pending', key: 'PENDING', count: statCounts.PENDING || 0, color: 'text-yellow-600' },
          { label: 'Confirmed', key: 'CONFIRMED', count: statCounts.CONFIRMED || 0, color: 'text-blue-600' },
          { label: 'Completed', key: 'COMPLETED', count: statCounts.COMPLETED || 0, color: 'text-green-600' },
          { label: 'Cancelled', key: 'CANCELLED', count: statCounts.CANCELLED || 0, color: 'text-red-500' },
        ].map(stat => (
          <button
            key={stat.key}
            onClick={() => { setStatusFilter(stat.key); setPage(1); }}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              statusFilter === stat.key
                ? 'border-purple-700 bg-purple-50'
                : 'border-gray-200 bg-white hover:border-purple-200'
            }`}
          >
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.count}</p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search by customer or service..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={e => { setDateFilter(e.target.value); setPage(1); }}
          className="px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
        />
        {dateFilter && (
          <button
            onClick={() => setDateFilter('')}
            className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm transition-colors"
          >
            Clear Date
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-700 mx-auto" />
            <p className="mt-3">Loading appointments...</p>
          </div>
        ) : filteredAppts.length === 0 ? (
          <div className="p-16 text-center">
            <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-gray-600">No appointments found</h3>
            <p className="text-gray-400 text-sm mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Customer</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Service</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3 hidden md:table-cell">Staff</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Date & Time</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Amount</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Status</th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredAppts.map(appt => (
                  <tr key={appt.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-purple-500" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 text-sm">
                            {appt.customer?.firstName} {appt.customer?.lastName}
                          </p>
                          <p className="text-xs text-gray-500">{appt.customer?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900 text-sm">{appt.appointmentServices?.map(item => item.name).join(', ') || appt.service?.name}</p>
                      <p className="text-xs text-gray-500">{appt.appointmentServices?.length ? appt.appointmentServices.reduce((total, item) => total + item.durationMinutes, 0) : (appt.service?.durationMinutes ?? appt.service?.duration)} min</p>
                    </td>
                    <td className="px-5 py-4 hidden md:table-cell">
                      <p className="text-sm text-gray-700">
                        {appt.staff?.user?.firstName} {appt.staff?.user?.lastName}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-gray-900">
                        {format(new Date(appt.startTime), 'MMM d, yyyy')}
                      </p>
                      <p className="text-xs text-gray-500">
                        {format(new Date(appt.startTime), 'h:mm a')}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900 text-sm">
                        PKR {Number(appt.totalAmount).toLocaleString('en-PK')}
                      </p>
                      <p className={`text-xs mt-0.5 ${appt.paymentStatus === 'PAID' ? 'text-green-600' : 'text-amber-600'}`}>
                        {appt.paymentStatus}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[appt.status] || ''}`}>
                        {STATUS_ICONS[appt.status]}
                        {appt.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelected(appt)}
                          className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {appt.status === 'PENDING' && (
                          <button
                            disabled={updating === appt.id}
                            onClick={() => handleStatusUpdate(appt.id, 'CONFIRMED')}
                            className="px-2.5 py-1 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                          >
                            Confirm
                          </button>
                        )}
                        {appt.status === 'CONFIRMED' && (
                          <button
                            disabled={updating === appt.id}
                            onClick={() => handleStatusUpdate(appt.id, 'COMPLETED')}
                            className="px-2.5 py-1 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`w-9 h-9 rounded-full text-sm font-medium transition-colors ${
                page === i + 1 ? 'bg-purple-700 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-purple-50'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Detail Panel */}
      {selected && (
        <AppointmentDetailPanel
          appointment={selected}
          onClose={() => setSelected(null)}
          onStatusUpdate={handleStatusUpdate}
          updating={updating === selected.id}
        />
      )}
    </div>
  );
}

function AppointmentDetailPanel({ appointment: appt, onClose, onStatusUpdate, updating }: {
  appointment: Appointment;
  onClose: () => void;
  onStatusUpdate: (id: string, status: string) => void;
  updating: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-end z-50" onClick={onClose}>
      <div className="bg-white w-full max-w-sm h-full overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Appointment Details</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <XCircle className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border ${STATUS_COLORS[appt.status]}`}>
            {STATUS_ICONS[appt.status]}
            {appt.status}
          </div>

          <div className="space-y-4">
            <Section label="Customer">
              <p className="font-semibold">{appt.customer?.firstName} {appt.customer?.lastName}</p>
              <p className="text-sm text-gray-500">{appt.customer?.email}</p>
              {appt.customer?.phone && <p className="text-sm text-gray-500">{appt.customer.phone}</p>}
            </Section>
            <Section label="Service">
              <p className="font-semibold">{appt.appointmentServices?.map(item => item.name).join(', ') || appt.service?.name}</p>
              <p className="text-sm text-gray-500">{appt.appointmentServices?.length ? appt.appointmentServices.reduce((total, item) => total + item.durationMinutes, 0) : (appt.service?.durationMinutes ?? appt.service?.duration)} minutes</p>
            </Section>
            <Section label="Stylist">
              <p className="font-semibold">{appt.staff?.user?.firstName} {appt.staff?.user?.lastName}</p>
            </Section>
            <Section label="Date & Time">
              <p className="font-semibold">{format(new Date(appt.startTime), 'EEEE, MMMM d, yyyy')}</p>
              <p className="text-sm text-gray-500">
                {format(new Date(appt.startTime), 'h:mm a')} – {format(new Date(appt.endTime), 'h:mm a')}
              </p>
            </Section>
            <Section label="Payment">
              <p className="font-bold text-purple-700 text-lg">PKR {Number(appt.totalAmount).toLocaleString('en-PK')}</p>
              <p className={`text-sm font-medium ${appt.paymentStatus === 'PAID' ? 'text-green-600' : 'text-amber-600'}`}>
                {appt.paymentStatus}
              </p>
            </Section>
            {appt.notes && (
              <Section label="Notes">
                <p className="text-sm text-gray-600 italic">{appt.notes}</p>
              </Section>
            )}
          </div>

          {/* Status Actions */}
          <div className="space-y-2">
            {appt.status === 'PENDING' && (
              <>
                <button
                  disabled={updating}
                  onClick={() => onStatusUpdate(appt.id, 'CONFIRMED')}
                  className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  Confirm Appointment
                </button>
                <button
                  disabled={updating}
                  onClick={() => onStatusUpdate(appt.id, 'CANCELLED')}
                  className="w-full py-2.5 border border-red-300 text-red-600 rounded-xl font-semibold hover:bg-red-50 disabled:opacity-50 transition-colors"
                >
                  Cancel Appointment
                </button>
              </>
            )}
            {appt.status === 'CONFIRMED' && (
              <>
                <button
                  disabled={updating}
                  onClick={() => onStatusUpdate(appt.id, 'COMPLETED')}
                  className="w-full py-2.5 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  Mark as Completed
                </button>
                <button
                  disabled={updating}
                  onClick={() => onStatusUpdate(appt.id, 'NO_SHOW')}
                  className="w-full py-2.5 border border-gray-300 text-gray-600 rounded-xl font-semibold hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  Mark No-Show
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">{label}</p>
      {children}
    </div>
  );
}
