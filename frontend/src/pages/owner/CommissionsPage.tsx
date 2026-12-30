import React, { useState, useEffect, useCallback } from 'react';
import { DollarSign, CheckCircle, Clock, TrendingUp, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { format } from 'date-fns';
import apiClient from '../../services/api.client';

interface CommissionRecord {
  id: string;
  status: 'PENDING' | 'APPROVED' | 'PAID';
  commissionAmount: number;
  serviceAmount: number;
  salonRevenue: number;
  commissionRate: number;
  calculatedAt: string;
  approvedAt?: string;
  paidAt?: string;
  staff: {
    id: string;
    user: { firstName: string; lastName: string; email: string };
  };
  appointment: {
    id: string;
    startTime: string;
    service: { name: string };
    customer: { firstName: string; lastName: string };
  };
}

interface Summary {
  totalRevenue: number;
  totalCommissions: number;
  totalSalonRevenue: number;
  pendingCount: number;
  approvedCount: number;
  paidCount: number;
  byStaff: Array<{
    staffId: string;
    staffName: string;
    totalAmount: number;
    pendingAmount: number;
    approvedAmount: number;
    paidAmount: number;
    count: number;
  }>;
}

const PKR = (n: number) => `PKR ${n.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;

export default function CommissionsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const salonId = user?.salonId || '';

  const [records, setRecords] = useState<CommissionRecord[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'PAID'>('ALL');
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [tab, setTab] = useState<'records' | 'summary'>('records');

  const apiBase = `/salons/${salonId}/commissions`;

  const load = useCallback(async () => {
    if (!salonId) return;
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const [recRes, sumRes] = await Promise.all([
        apiClient.get(apiBase, { params }),
        apiClient.get(`${apiBase}/summary`, { params: { period } }),
      ]);
      setRecords(recRes.data.data || []);
      setSummary(sumRes.data.data);
    } catch {
      showToast('error', 'Failed to load commissions');
    } finally {
      setLoading(false);
    }
  }, [salonId, statusFilter, period]);

  useEffect(() => { load(); }, [load]);

  const handleApprove = async (id: string) => {
    try {
      await apiClient.patch(`${apiBase}/${id}/approve`);
      showToast('success', 'Commission approved');
      load();
    } catch (err: any) {
      showToast('error', err?.response?.data?.message || 'Failed to approve');
    }
  };

  const handleMarkPaid = async (id: string) => {
    try {
      await apiClient.patch(`${apiBase}/${id}/pay`, { paidAt: new Date().toISOString() });
      showToast('success', 'Commission marked as paid');
      load();
    } catch (err: any) {
      showToast('error', err?.response?.data?.message || 'Failed to mark paid');
    }
  };

  const handleBulkApprove = async () => {
    if (selected.length === 0) return;
    setBulkLoading(true);
    try {
      const res = await apiClient.post(`${apiBase}/bulk-approve`, { commissionIds: selected });
      showToast('success', `${res.data.data.approved} commissions approved`);
      setSelected([]);
      load();
    } catch {
      showToast('error', 'Bulk approve failed');
    } finally {
      setBulkLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  };

  const pendingRecords = records.filter(r => r.status === 'PENDING');

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Commission Management</h1>
        <p className="text-gray-500 mt-1">Track, approve, and pay staff commissions</p>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <SummaryCard icon={<TrendingUp />} label="Total Revenue" value={PKR(summary.totalRevenue)} color="text-purple-700" bg="bg-purple-50" />
          <SummaryCard icon={<DollarSign />} label="Total Commissions" value={PKR(summary.totalCommissions)} color="text-amber-600" bg="bg-amber-50" />
          <SummaryCard icon={<Clock />} label="Pending Approval" value={summary.pendingCount.toString()} color="text-yellow-600" bg="bg-yellow-50" />
          <SummaryCard icon={<CheckCircle />} label="Paid Out" value={summary.paidCount.toString()} color="text-green-600" bg="bg-green-50" />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
        {(['records', 'summary'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              tab === t ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'records' ? 'All Records' : 'Staff Summary'}
          </button>
        ))}
      </div>

      {tab === 'records' ? (
        <>
          {/* Filters + Bulk Actions */}
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="flex gap-2">
              {(['ALL', 'PENDING', 'APPROVED', 'PAID'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => { setStatusFilter(s); setSelected([]); }}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    statusFilter === s ? 'bg-purple-700 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-purple-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            {selected.length > 0 && (
              <button
                onClick={handleBulkApprove}
                disabled={bulkLoading}
                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors ml-auto"
              >
                {bulkLoading ? 'Approving...' : `Approve ${selected.length} Selected`}
              </button>
            )}
          </div>

          {/* Records Table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-10 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-700 mx-auto" />
              </div>
            ) : records.length === 0 ? (
              <div className="p-16 text-center">
                <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-gray-600">No commission records</h3>
                <p className="text-gray-400 text-sm mt-1">Commissions are generated when appointments are completed</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-5 py-3 w-10">
                        {pendingRecords.length > 0 && (
                          <input
                            type="checkbox"
                            checked={pendingRecords.every(r => selected.includes(r.id))}
                            onChange={(e) => {
                              if (e.target.checked) setSelected(pendingRecords.map(r => r.id));
                              else setSelected([]);
                            }}
                            className="w-4 h-4 rounded text-purple-600"
                          />
                        )}
                      </th>
                      {['Staff', 'Service / Customer', 'Date', 'Service Amount', 'Rate', 'Commission', 'Status', 'Actions'].map(h => (
                        <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {records.map(rec => (
                      <tr key={rec.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-5 py-4">
                          {rec.status === 'PENDING' && (
                            <input
                              type="checkbox"
                              checked={selected.includes(rec.id)}
                              onChange={() => toggleSelect(rec.id)}
                              className="w-4 h-4 rounded text-purple-600"
                            />
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-gray-900 text-sm">
                            {rec.staff.user.firstName} {rec.staff.user.lastName}
                          </p>
                          <p className="text-xs text-gray-500">{rec.staff.user.email}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-gray-900">{rec.appointment.service.name}</p>
                          <p className="text-xs text-gray-500">
                            {rec.appointment.customer.firstName} {rec.appointment.customer.lastName}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600">
                          {format(new Date(rec.calculatedAt), 'MMM d, yyyy')}
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-semibold text-gray-900">{PKR(Number(rec.serviceAmount))}</span>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600">
                          {Number(rec.commissionRate)}%
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-bold text-amber-600">{PKR(Number(rec.commissionAmount))}</span>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={rec.status} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex gap-2">
                            {rec.status === 'PENDING' && (
                              <button
                                onClick={() => handleApprove(rec.id)}
                                className="px-2.5 py-1 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition-colors"
                              >
                                Approve
                              </button>
                            )}
                            {rec.status === 'APPROVED' && (
                              <button
                                onClick={() => handleMarkPaid(rec.id)}
                                className="px-2.5 py-1 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors"
                              >
                                Mark Paid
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
        </>
      ) : (
        /* Staff Summary Tab */
        <div>
          <div className="flex gap-2 mb-5">
            {(['daily', 'weekly', 'monthly'] as const).map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                  period === p ? 'bg-purple-700 text-white' : 'bg-white border border-gray-200 text-gray-600'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          {summary && summary.byStaff.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {summary.byStaff.map(staff => (
                <div key={staff.staffId} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-gray-900">{staff.staffName}</h3>
                      <p className="text-sm text-gray-500">{staff.count} appointment{staff.count !== 1 ? 's' : ''}</p>
                    </div>
                    <span className="text-xl font-bold text-purple-700">{PKR(staff.totalAmount)}</span>
                  </div>
                  <div className="space-y-2">
                    <ProgressBar label="Pending" amount={staff.pendingAmount} total={staff.totalAmount} color="bg-yellow-400" />
                    <ProgressBar label="Approved" amount={staff.approvedAmount} total={staff.totalAmount} color="bg-blue-400" />
                    <ProgressBar label="Paid" amount={staff.paidAmount} total={staff.totalAmount} color="bg-green-400" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
              <TrendingUp className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No commission data for this period</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ icon, label, value, color, bg }: {
  icon: React.ReactNode; label: string; value: string; color: string; bg: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className={`w-10 h-10 ${bg} ${color} rounded-xl flex items-center justify-center mb-3`}>
        {React.cloneElement(icon as React.ReactElement, { className: 'w-5 h-5' })}
      </div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-xl font-bold mt-1 ${color}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING:  'bg-yellow-50 text-yellow-700 border-yellow-200',
    APPROVED: 'bg-blue-50 text-blue-700 border-blue-200',
    PAID:     'bg-green-50 text-green-700 border-green-200',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${styles[status] || ''}`}>
      {status === 'PAID' && <Check className="w-3 h-3" />}
      {status}
    </span>
  );
}

function ProgressBar({ label, amount, total, color }: {
  label: string; amount: number; total: number; color: string;
}) {
  const pct = total > 0 ? (amount / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-500">{label}</span>
        <span className="font-medium text-gray-700">{`PKR ${amount.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`}</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
