import React, { useState, useEffect } from 'react';
import { Plus, User, Edit2, Trash2, Phone, Mail, Percent, X } from 'lucide-react';
import { staffApi } from '../../services/api.service';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import type { SalonStaff, StaffRole } from '../../types';

const staffRoles: { value: StaffRole; label: string }[] = [
  { value: 'MANAGER', label: 'Manager' },
  { value: 'STYLIST', label: 'Stylist' },
  { value: 'BARBER', label: 'Barber' },
  { value: 'ASSISTANT', label: 'Assistant' },
  { value: 'RECEPTIONIST', label: 'Receptionist' },
];

export default function StaffPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const salonId = user?.salonId || '';

  const [staffList, setStaffList] = useState<SalonStaff[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<SalonStaff | null>(null);

  useEffect(() => {
    if (salonId) loadStaff();
  }, [salonId]);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const res = await staffApi.list(salonId, {});
      setStaffList(res.data.data || []);
    } catch {
      showToast('error', 'Failed to load staff');
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (staffId: string) => {
    if (!confirm('Deactivate this staff member?')) return;
    try {
      await staffApi.deactivate(salonId, staffId);
      showToast('success', 'Staff member deactivated');
      loadStaff();
    } catch {
      showToast('error', 'Failed to deactivate staff');
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Staff Management</h1>
          <p className="text-gray-500 mt-1">Manage your team, roles, and commission rates</p>
        </div>
        <button
          onClick={() => { setEditingStaff(null); setShowAddModal(true); }}
          className="flex items-center gap-2 px-5 py-2.5 bg-purple-700 text-white rounded-xl font-semibold hover:bg-purple-800 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Staff Member
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Staff', value: staffList.length, color: 'text-purple-700' },
          { label: 'Active', value: staffList.filter(s => s.isActive).length, color: 'text-green-600' },
          { label: 'Inactive', value: staffList.filter(s => !s.isActive).length, color: 'text-gray-500' },
          { label: 'Avg Commission', value: `${staffList.length > 0 ? Math.round(staffList.reduce((s, st) => s + Number(st.commissionRate || 0), 0) / staffList.length) : 0}%`, color: 'text-amber-600' },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Staff Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-200 p-5 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : staffList.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
          <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-600 mb-2">No staff members yet</h3>
          <p className="text-gray-400 mb-6">Add your first team member to get started</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 bg-purple-700 text-white rounded-xl font-semibold hover:bg-purple-800 transition-colors"
          >
            Add First Staff Member
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {staffList.map(staff => (
            <StaffCard
              key={staff.id}
              staff={staff}
              onEdit={() => { setEditingStaff(staff); setShowAddModal(true); }}
              onDeactivate={() => handleDeactivate(staff.id)}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <StaffModal
          salonId={salonId}
          staff={editingStaff}
          onClose={() => { setShowAddModal(false); setEditingStaff(null); }}
          onSaved={() => { setShowAddModal(false); setEditingStaff(null); loadStaff(); showToast('success', editingStaff ? 'Staff updated' : 'Staff member added'); }}
        />
      )}
    </div>
  );
}

// ─── Staff Card ───────────────────────────────────────────────────────────────
function StaffCard({ staff, onEdit, onDeactivate }: {
  staff: SalonStaff;
  onEdit: () => void;
  onDeactivate: () => void;
}) {
  return (
    <div className={`bg-white rounded-2xl border p-5 transition-shadow hover:shadow-md ${
      staff.isActive ? 'border-gray-200' : 'border-gray-100 opacity-60'
    }`}>
      <div className="flex items-start gap-4">
        <div className="relative flex-shrink-0">
          <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center overflow-hidden">
            {staff.user?.profileImage ? (
              <img src={staff.user.profileImage} alt="" className="w-full h-full object-cover" />
            ) : (
              <User className="w-8 h-8 text-purple-400" />
            )}
          </div>
          <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white ${
            staff.isActive ? 'bg-green-500' : 'bg-gray-400'
          }`} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-bold text-gray-900 truncate">
                {staff.user?.firstName} {staff.user?.lastName}
              </h3>
              <p className="text-sm text-purple-600 font-medium">{staff.staffRole || staff.role || 'Stylist'}</p>
            </div>
            <div className="flex gap-1 ml-2">
              <button onClick={onEdit} className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors">
                <Edit2 className="w-4 h-4" />
              </button>
              {staff.isActive && (
                <button onClick={onDeactivate} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 space-y-1.5">
            {staff.user?.email && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{staff.user.email}</span>
              </div>
            )}
            {staff.user?.phone && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{staff.user.phone}</span>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center gap-3">
            <div className="flex items-center gap-1 px-2 py-1 bg-amber-50 rounded-lg">
              <Percent className="w-3 h-3 text-amber-600" />
              <span className="text-xs font-semibold text-amber-700">{Number(staff.commissionRate || 0)}% commission</span>
            </div>
            {!staff.isActive && (
              <span className="px-2 py-1 bg-gray-100 text-gray-500 text-xs rounded-lg font-medium">Inactive</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Staff Modal ──────────────────────────────────────────────────────────────
function StaffModal({ salonId, staff, onClose, onSaved }: {
  salonId: string;
  staff: SalonStaff | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    email: staff?.user?.email || '',
    firstName: staff?.user?.firstName || '',
    lastName: staff?.user?.lastName || '',
    phone: staff?.user?.phone || '',
    role: staff?.staffRole || 'STYLIST',
    commissionRate: String(Number(staff?.commissionRate || 35)),
    bio: staff?.bio || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (staff) {
        await staffApi.update(salonId, staff.id, {
          staffRole: form.role,
          commissionRate: Number(form.commissionRate),
          bio: form.bio,
        });
      } else {
        await staffApi.add(salonId, {
          email: form.email,
          firstName: form.firstName,
          lastName: form.lastName,
          phone: form.phone,
          staffRole: form.role,
          commissionRate: Number(form.commissionRate),
          bio: form.bio,
        });
      }
      onSaved();
    } catch (err: any) {
      const validationMessage = Array.isArray(err?.errors) ? err.errors[0]?.message : undefined;
      setError(validationMessage || err?.message || 'Failed to save staff member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">{staff ? 'Edit Staff Member' : 'Add Staff Member'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
          )}

          {!staff && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                  <input
                    required
                    value={form.firstName}
                    onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    placeholder="Ayesha"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                  <input
                    required
                    value={form.lastName}
                    onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    placeholder="Khan"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                  placeholder="staff@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                  placeholder="+92 300 1234567"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role / Title *</label>
            <select
              required
              value={form.role}
              onChange={e => setForm(f => ({ ...f, role: e.target.value as StaffRole }))}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
            >
              {staffRoles.map(role => (
                <option key={role.value} value={role.value}>{role.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Commission Rate (%) *
            </label>
            <input
              required
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={form.commissionRate}
              onChange={e => setForm(f => ({ ...f, commissionRate: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
            />
            <p className="text-xs text-gray-400 mt-1">
              Default commission % for this staff member
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bio / Specialization</label>
            <textarea
              value={form.bio}
              onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm resize-none"
              placeholder="Specializes in balayage, color treatments..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors text-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl bg-purple-700 text-white font-semibold hover:bg-purple-800 disabled:opacity-50 transition-colors text-sm"
            >
              {loading ? 'Saving...' : staff ? 'Save Changes' : 'Add Staff Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
