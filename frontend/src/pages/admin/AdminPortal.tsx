import { useState, useEffect } from 'react';
import { Building2, Users, Calendar, TrendingUp, Shield, Ban, CheckCircle, Search, ChevronLeft, ChevronRight, RefreshCw, Plus, Pencil, Trash2, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../services/api.client';
import { format } from 'date-fns';

interface SalonRow {
  id: string;
  name: string;
  slug: string;
  city: string;
  description?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive: boolean;
  createdAt: string;
  owner: { id: string; firstName: string; lastName: string; email: string };
  _count?: { appointments: number; staff: number; services: number };
  averageRating?: number;
}

interface SystemStats {
  totalSalons: number;
  activeSalons: number;
  totalUsers: number;
  totalCustomers: number;
  totalAppointments: number;
  completedAppointments: number;
  totalRevenue: number;
}

interface UserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  role: 'SUPER_ADMIN' | 'SALON_OWNER' | 'STAFF' | 'CUSTOMER';
  isActive: boolean;
  createdAt: string;
}

export default function AdminPortal() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [salons, setSalons] = useState<SalonRow[]>([]);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [tab, setTab] = useState<'overview' | 'salons' | 'users'>('overview');
  const [users, setUsers] = useState<UserRow[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState(false);
  const [usersSearch, setUsersSearch] = useState('');
  const [usersRole, setUsersRole] = useState('ALL');
  const [usersStatus, setUsersStatus] = useState('ALL');
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersTotalPages, setUsersTotalPages] = useState(1);
  const [usersReload, setUsersReload] = useState(0);
  const [userEditor, setUserEditor] = useState<UserRow | 'create' | null>(null);
  const [salonEditor, setSalonEditor] = useState<SalonRow | 'create' | null>(null);
  const [salonOwners, setSalonOwners] = useState<UserRow[]>([]);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (tab !== 'users') return;
    let active = true;
    setUsersLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await apiClient.get('/admin/users', {
          params: {
            page: usersPage,
            limit: 10,
            search: usersSearch.trim() || undefined,
            role: usersRole === 'ALL' ? undefined : usersRole,
            isActive: usersStatus === 'ALL' ? undefined : usersStatus === 'ACTIVE',
          },
        });
        if (!active) return;
        setUsers(response.data.data || []);
        setUsersTotal(response.data.pagination?.total || 0);
        setUsersTotalPages(response.data.pagination?.totalPages || 1);
        setUsersError(false);
      } catch {
        if (!active) return;
        setUsers([]);
        setUsersError(true);
        showToast('error', 'Failed to load users');
      } finally {
        if (active) setUsersLoading(false);
      }
    }, usersSearch ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [tab, usersPage, usersRole, usersStatus, usersSearch, usersReload, showToast]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [salonsRes, statsRes] = await Promise.all([
        apiClient.get('/admin/salons'),
        apiClient.get('/admin/stats'),
      ]);
      setSalons(salonsRes.data.data || []);
      setStats(statsRes.data.data);
    } catch {
      // Fallback mock for demo — real data once backend admin routes are added
      setSalons([]);
      setStats({
        totalSalons: 0, activeSalons: 0, totalUsers: 0, totalCustomers: 0,
        totalAppointments: 0, completedAppointments: 0, totalRevenue: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleSalonStatus = async (salonId: string, isActive: boolean) => {
    try {
      await apiClient.patch(`/admin/salons/${salonId}`, { isActive: !isActive });
      showToast('success', `Salon ${isActive ? 'suspended' : 'activated'}`);
      loadData();
    } catch {
      showToast('error', 'Failed to update salon status');
    }
  };

  const deleteUser = async (account: UserRow) => {
    if (account.id === user?.id) {
      showToast('error', 'You cannot delete your own super admin account');
      return;
    }
    if (!window.confirm(`Delete ${account.firstName} ${account.lastName}? Accounts with salon or appointment history cannot be deleted.`)) return;
    try {
      await apiClient.delete(`/admin/users/${account.id}`);
      showToast('success', 'User deleted');
      setUsersReload(value => value + 1);
      void loadData();
    } catch (error) {
      showToast('error', 'Could not delete user', (error as { message?: string })?.message);
    }
  };

  const openSalonEditor = async (salon: SalonRow | 'create') => {
    if (salon === 'create') {
      try {
        const response = await apiClient.get('/admin/users', { params: { role: 'SALON_OWNER', limit: 100, page: 1 } });
        setSalonOwners(response.data.data || []);
      } catch (error) {
        showToast('error', 'Could not load salon owners', (error as { message?: string })?.message);
        return;
      }
    }
    setSalonEditor(salon);
  };

  const deleteSalon = async (salon: SalonRow) => {
    if (!window.confirm(`Permanently delete ${salon.name}? Salons with appointments or financial history cannot be deleted; suspend those instead.`)) return;
    try {
      await apiClient.delete(`/admin/salons/${salon.id}`);
      showToast('success', 'Salon deleted');
      void loadData();
    } catch (error) {
      showToast('error', 'Could not delete salon', (error as { message?: string })?.message);
    }
  };

  const filteredSalons = salons.filter(s => {
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.owner?.email?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? s.isActive : !s.isActive);
    return matchSearch && matchStatus;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-700 rounded-xl flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">SalonCraft Admin</h1>
              <p className="text-sm text-gray-500">Super Admin Portal</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-purple-50 rounded-xl">
            <Shield className="w-4 h-4 text-purple-600" />
            <span className="text-sm font-medium text-purple-700">{user?.firstName} {user?.lastName}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Tabs */}
        <div className="flex gap-1 mb-8 bg-gray-100 p-1 rounded-xl w-fit">
          {(['overview', 'salons', 'users'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                tab === t ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div>
            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-8">
              {[
                { icon: Building2, label: 'Total Salons', value: stats?.totalSalons ?? 0, sub: `${stats?.activeSalons ?? 0} active`, color: 'text-purple-700', bg: 'bg-purple-50' },
                { icon: Users, label: 'Total Users', value: stats?.totalUsers ?? 0, sub: `${stats?.totalCustomers ?? 0} customers`, color: 'text-blue-600', bg: 'bg-blue-50' },
                { icon: Calendar, label: 'Total Appointments', value: stats?.totalAppointments ?? 0, sub: `${stats?.completedAppointments ?? 0} completed`, color: 'text-green-600', bg: 'bg-green-50' },
                { icon: TrendingUp, label: 'Gross Payment Volume', value: `PKR ${(stats?.totalRevenue ?? 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`, sub: 'Completed payments · all salons · all time', color: 'text-amber-600', bg: 'bg-amber-50' },
              ].map(stat => (
                <div key={stat.label} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                  <div className={`w-10 h-10 ${stat.bg} rounded-xl flex items-center justify-center mb-3`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
                  <p className="text-xs text-gray-400 mt-1">{stat.sub}</p>
                </div>
              ))}
            </div>

            {/* Recent Salons */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
              <div className="p-5 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-900">Recently Registered Salons</h2>
              </div>
              <div className="divide-y divide-gray-100">
                {salons.slice(0, 5).map(salon => (
                  <SalonRow key={salon.id} salon={salon} onToggleStatus={toggleSalonStatus} onEdit={value => void openSalonEditor(value)} onDelete={deleteSalon} />
                ))}
                {salons.length === 0 && !loading && (
                  <div className="p-10 text-center text-gray-400">No salons registered yet</div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'salons' && (
          <div>
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><h2 className="text-xl font-bold text-gray-900">Salon Management</h2><p className="mt-1 text-sm text-gray-500">Create, edit, suspend, or remove salons.</p></div>
              <button onClick={() => void openSalonEditor('create')} className="inline-flex items-center gap-2 rounded-xl bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800"><Plus className="h-4 w-4" /> Add salon</button>
            </div>
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-5">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search by name or owner email..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                />
              </div>
              <div className="flex gap-2">
                {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                      statusFilter === f ? 'bg-purple-700 text-white' : 'bg-white border border-gray-200 text-gray-600'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              {loading ? (
                <div className="p-10 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-700 mx-auto" />
                </div>
              ) : filteredSalons.length === 0 ? (
                <div className="p-16 text-center">
                  <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No salons found</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredSalons.map(salon => (
                    <SalonRow key={salon.id} salon={salon} onToggleStatus={toggleSalonStatus} onEdit={value => void openSalonEditor(value)} onDelete={deleteSalon} detailed />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">User Management</h2>
                <p className="text-sm text-gray-500 mt-1">Browse platform accounts by role and account status.</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setUsersReload(value => value + 1)}
                  disabled={usersLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${usersLoading ? 'animate-spin' : ''}`} /> Refresh
                </button>
                <button
                  onClick={() => setUserEditor('create')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800"
                >
                  <Plus className="h-4 w-4" /> Add user
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  value={usersSearch}
                  onChange={event => { setUsersSearch(event.target.value); setUsersPage(1); }}
                  placeholder="Search name or email..."
                  className="w-full rounded-xl border border-gray-300 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <select
                value={usersRole}
                onChange={event => { setUsersRole(event.target.value); setUsersPage(1); }}
                aria-label="Filter users by role"
                className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700"
              >
                <option value="ALL">All roles</option>
                <option value="SUPER_ADMIN">Super admins</option>
                <option value="SALON_OWNER">Salon owners</option>
                <option value="STAFF">Staff</option>
                <option value="CUSTOMER">Customers</option>
              </select>
              <select
                value={usersStatus}
                onChange={event => { setUsersStatus(event.target.value); setUsersPage(1); }}
                aria-label="Filter users by account status"
                className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700"
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <p className="text-sm text-gray-500">{usersTotal.toLocaleString()} accounts</p>
                <p className="text-xs text-gray-400">Most recently registered first</p>
              </div>
              {usersLoading ? (
                <div className="p-12 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-b-2 border-purple-700" />
                </div>
              ) : usersError ? (
                <div className="p-12 text-center text-sm text-red-600">Could not load users. Use Refresh to try again.</div>
              ) : users.length === 0 ? (
                <div className="p-12 text-center">
                  <Users className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                  <p className="text-sm text-gray-500">No users match these filters.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">User</th>
                        <th className="px-5 py-3 font-semibold">Role</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold">Joined</th>
                        <th className="px-5 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {users.map(account => (
                        <tr key={account.id} className="hover:bg-gray-50/70">
                          <td className="px-5 py-4">
                            <p className="font-medium text-gray-900">{account.firstName} {account.lastName}</p>
                            <p className="mt-0.5 text-sm text-gray-500">{account.email}</p>
                          </td>
                          <td className="px-5 py-4">
                            <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700">
                              {account.role.replace('_', ' ').toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase())}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${account.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                              {account.isActive ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-500">
                            {format(new Date(account.createdAt), 'MMM d, yyyy')}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-1">
                              <button
                                onClick={() => setUserEditor(account)}
                                title="Edit user"
                                className="rounded-lg p-2 text-gray-500 hover:bg-purple-50 hover:text-purple-700"
                              ><Pencil className="h-4 w-4" /></button>
                              <button
                                onClick={() => void deleteUser(account)}
                                disabled={account.id === user?.id}
                                title={account.id === user?.id ? 'You cannot delete your own account' : 'Delete user'}
                                className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                              ><Trash2 className="h-4 w-4" /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {!usersLoading && !usersError && usersTotal > 0 && (
                <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3">
                  <p className="text-xs text-gray-500">Page {usersPage} of {usersTotalPages}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setUsersPage(page => Math.max(1, page - 1))}
                      disabled={usersPage <= 1}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 disabled:opacity-40"
                    ><ChevronLeft className="h-4 w-4" /> Previous</button>
                    <button
                      onClick={() => setUsersPage(page => Math.min(usersTotalPages, page + 1))}
                      disabled={usersPage >= usersTotalPages}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 disabled:opacity-40"
                    >Next <ChevronRight className="h-4 w-4" /></button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {userEditor && (
        <UserEditorModal
          account={userEditor === 'create' ? null : userEditor}
          isSelf={userEditor !== 'create' && userEditor.id === user?.id}
          onClose={() => setUserEditor(null)}
          onSaved={() => {
            setUserEditor(null);
            setUsersReload(value => value + 1);
            void loadData();
          }}
        />
      )}
      {salonEditor && (
        <SalonEditorModal
          salon={salonEditor === 'create' ? null : salonEditor}
          owners={salonOwners}
          onClose={() => setSalonEditor(null)}
          onSaved={() => { setSalonEditor(null); void loadData(); }}
        />
      )}
    </div>
  );
}

function SalonRow({ salon, onToggleStatus, onEdit, onDelete, detailed }: {
  salon: SalonRow;
  onToggleStatus: (id: string, current: boolean) => void;
  onEdit: (salon: SalonRow) => void;
  onDelete: (salon: SalonRow) => void;
  detailed?: boolean;
}) {
  return (
    <div className="p-5 flex items-center gap-4 hover:bg-gray-50 transition-colors">
      <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
        <Building2 className="w-5 h-5 text-purple-500" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-gray-900 truncate">{salon.name}</p>
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
            salon.isActive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
          }`}>
            {salon.isActive ? 'Active' : 'Suspended'}
          </span>
        </div>
        <p className="text-sm text-gray-500 truncate">
          {salon.city} · Owner: {salon.owner?.firstName} {salon.owner?.lastName} ({salon.owner?.email})
        </p>
        {detailed && salon._count && (
          <div className="flex gap-4 mt-1">
            <span className="text-xs text-gray-400">{salon._count.appointments} appointments</span>
            <span className="text-xs text-gray-400">{salon._count.staff} staff</span>
            <span className="text-xs text-gray-400">{salon._count.services} services</span>
          </div>
        )}
      </div>

      {salon.createdAt && (
        <p className="text-xs text-gray-400 hidden sm:block flex-shrink-0">
          {format(new Date(salon.createdAt), 'MMM d, yyyy')}
        </p>
      )}

      <div className="flex gap-2 flex-shrink-0">
        <button
          onClick={() => onEdit(salon)}
          title="Edit salon"
          className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-purple-50 hover:text-purple-700"
        ><Pencil className="h-4 w-4" /></button>
        <button
          onClick={() => onToggleStatus(salon.id, salon.isActive)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            salon.isActive
              ? 'text-red-600 hover:bg-red-50 border border-red-200'
              : 'text-green-600 hover:bg-green-50 border border-green-200'
          }`}
        >
          {salon.isActive ? <><Ban className="w-3.5 h-3.5" /> Suspend</> : <><CheckCircle className="w-3.5 h-3.5" /> Activate</>}
        </button>
        <button
          onClick={() => onDelete(salon)}
          title="Delete salon (only when it has no business history)"
          className="rounded-lg border border-red-200 p-2 text-red-500 hover:bg-red-50"
        ><Trash2 className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

function UserEditorModal({ account, isSelf, onClose, onSaved }: {
  account: UserRow | null;
  isSelf: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    firstName: account?.firstName || '',
    lastName: account?.lastName || '',
    email: account?.email || '',
    phone: account?.phone || '',
    role: account?.role || 'CUSTOMER',
    isActive: account?.isActive ?? true,
    password: '',
  });
  const inputClass = 'mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const payload: Record<string, unknown> = {
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone || null,
      ...(isSelf ? {} : { role: form.role, isActive: form.isActive }),
      ...(form.password ? { password: form.password } : {}),
    };
    try {
      if (account) await apiClient.patch(`/admin/users/${account.id}`, payload);
      else await apiClient.post('/admin/users', { ...payload, role: form.role, password: form.password });
      showToast('success', account ? 'User updated' : 'User created');
      onSaved();
    } catch (error) {
      showToast('error', account ? 'Could not update user' : 'Could not create user', (error as { message?: string })?.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="user-editor-title" className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 id="user-editor-title" className="text-lg font-bold text-gray-900">{account ? 'Edit user' : 'Create user'}</h2>
            <p className="mt-1 text-xs text-gray-500">Manage account profile, role, and access status.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"><X className="h-5 w-5" /></button>
        </header>
        <form onSubmit={submit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">First name<input required maxLength={50} className={inputClass} value={form.firstName} onChange={e => setForm(current => ({ ...current, firstName: e.target.value }))} /></label>
            <label className="text-sm font-medium text-gray-700">Last name<input required maxLength={50} className={inputClass} value={form.lastName} onChange={e => setForm(current => ({ ...current, lastName: e.target.value }))} /></label>
          </div>
          <label className="block text-sm font-medium text-gray-700">Email<input required type="email" className={inputClass} value={form.email} onChange={e => setForm(current => ({ ...current, email: e.target.value }))} /></label>
          <label className="block text-sm font-medium text-gray-700">Phone<input type="tel" maxLength={40} className={inputClass} value={form.phone} onChange={e => setForm(current => ({ ...current, phone: e.target.value }))} /></label>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">Role
              <select disabled={isSelf} className={`${inputClass} disabled:bg-gray-100`} value={form.role} onChange={e => setForm(current => ({ ...current, role: e.target.value as UserRow['role'] }))}>
                <option value="SUPER_ADMIN">Super admin</option><option value="SALON_OWNER">Salon owner</option><option value="STAFF">Staff</option><option value="CUSTOMER">Customer</option>
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700">Account status
              <select disabled={isSelf} className={`${inputClass} disabled:bg-gray-100`} value={form.isActive ? 'ACTIVE' : 'SUSPENDED'} onChange={e => setForm(current => ({ ...current, isActive: e.target.value === 'ACTIVE' }))}>
                <option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">{account ? 'Set new password (optional)' : 'Temporary password'}
            <input required={!account} minLength={8} maxLength={100} type="password" autoComplete="new-password" className={inputClass} value={form.password} onChange={e => setForm(current => ({ ...current, password: e.target.value }))} />
          </label>
          {isSelf && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Your own role and access status are locked to protect the admin account.</p>}
          <footer className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50">{saving ? 'Saving…' : account ? 'Save changes' : 'Create user'}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function SalonEditorModal({ salon, owners, onClose, onSaved }: {
  salon: SalonRow | null;
  owners: UserRow[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: salon?.name || '',
    ownerId: owners[0]?.id || '',
    city: salon?.city || '',
    address: salon?.address || '',
    phone: salon?.phone || '',
    email: salon?.email || '',
    description: salon?.description || '',
  });
  const inputClass = 'mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      city: form.city || null,
      address: form.address || null,
      phone: form.phone || null,
      email: form.email || null,
      description: form.description || null,
      ...(!salon ? { ownerId: form.ownerId } : {}),
    };
    try {
      if (salon) await apiClient.patch(`/admin/salons/${salon.id}`, payload);
      else await apiClient.post('/admin/salons', payload);
      showToast('success', salon ? 'Salon updated' : 'Salon created');
      onSaved();
    } catch (error) {
      showToast('error', salon ? 'Could not update salon' : 'Could not create salon', (error as { message?: string })?.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="salon-editor-title" className="w-full max-w-xl rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 id="salon-editor-title" className="text-lg font-bold text-gray-900">{salon ? 'Edit salon' : 'Create salon'}</h2>
            <p className="mt-1 text-xs text-gray-500">{salon ? 'Update its public business details.' : 'New salons start with 10 AM–10 PM operating hours.'}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"><X className="h-5 w-5" /></button>
        </header>
        <form onSubmit={submit} className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">Salon name<input required minLength={2} maxLength={100} className={inputClass} value={form.name} onChange={e => setForm(current => ({ ...current, name: e.target.value }))} /></label>
          {!salon ? (
            <label className="text-sm font-medium text-gray-700 sm:col-span-2">Owner
              <select required className={inputClass} value={form.ownerId} onChange={e => setForm(current => ({ ...current, ownerId: e.target.value }))}>
                <option value="">Select a salon owner</option>
                {owners.map(owner => <option key={owner.id} value={owner.id}>{owner.firstName} {owner.lastName} · {owner.email}</option>)}
              </select>
              {owners.length === 0 && <span className="mt-1 block text-xs text-red-600">Create a Salon Owner user before creating a salon.</span>}
            </label>
          ) : (
            <div className="text-sm sm:col-span-2"><span className="font-medium text-gray-700">Owner</span><p className="mt-1 rounded-xl bg-gray-50 px-3 py-2.5 text-gray-600">{salon.owner.firstName} {salon.owner.lastName} · {salon.owner.email}</p></div>
          )}
          <label className="text-sm font-medium text-gray-700">City<input maxLength={100} className={inputClass} value={form.city} onChange={e => setForm(current => ({ ...current, city: e.target.value }))} /></label>
          <label className="text-sm font-medium text-gray-700">Phone<input type="tel" maxLength={40} className={inputClass} value={form.phone} onChange={e => setForm(current => ({ ...current, phone: e.target.value }))} /></label>
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">Business email<input type="email" className={inputClass} value={form.email} onChange={e => setForm(current => ({ ...current, email: e.target.value }))} /></label>
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">Address<input maxLength={255} className={inputClass} value={form.address} onChange={e => setForm(current => ({ ...current, address: e.target.value }))} /></label>
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">Description<textarea maxLength={1000} rows={3} className={inputClass} value={form.description} onChange={e => setForm(current => ({ ...current, description: e.target.value }))} /></label>
          <footer className="flex justify-end gap-3 pt-2 sm:col-span-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700">Cancel</button>
            <button type="submit" disabled={saving || (!salon && owners.length === 0)} className="rounded-xl bg-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50">{saving ? 'Saving…' : salon ? 'Save changes' : 'Create salon'}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
