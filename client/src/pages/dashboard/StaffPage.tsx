import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Edit2, Plus, ShieldCheck, Trash2, UserCheck, UserX } from 'lucide-react';
import { ApiError } from '../../services/api';
import {
  managementService,
  type StaffMember,
  type StaffPermissions,
  type StaffRole,
} from '../../services/managementService';

const PERMISSION_LABELS: Array<{ key: keyof StaffPermissions; label: string }> = [
  { key: 'manageMenu', label: 'Manage Menu & Categories' },
  { key: 'manageTables', label: 'Manage Tables & QR Codes' },
  { key: 'verifyLoyalty', label: 'Verify Loyalty Visits & Rewards' },
  { key: 'manageOrders', label: 'Manage Digital Orders & Waiter Calls' },
  { key: 'viewAnalytics', label: 'View Business Analytics' },
  { key: 'manageStaff', label: 'Manage Staff Members' },
  { key: 'manageSettings', label: 'Manage Restaurant Settings' },
];

const FALLBACK_ROLE_PERMS: Record<StaffRole, StaffPermissions> = {
  MANAGER: {
    manageMenu: true,
    manageTables: true,
    verifyLoyalty: true,
    manageOrders: true,
    viewAnalytics: true,
    manageStaff: true,
    manageSettings: false,
  },
  CASHIER: {
    manageMenu: false,
    manageTables: false,
    verifyLoyalty: true,
    manageOrders: true,
    viewAnalytics: false,
    manageStaff: false,
    manageSettings: false,
  },
  RESTAURANT_STAFF: {
    manageMenu: false,
    manageTables: false,
    verifyLoyalty: true,
    manageOrders: false,
    viewAnalytics: false,
    manageStaff: false,
    manageSettings: false,
  },
};

export function StaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roleDefaults, setRoleDefaults] =
    useState<Record<StaffRole, StaffPermissions>>(FALLBACK_ROLE_PERMS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [role, setRole] = useState<StaffRole>('RESTAURANT_STAFF');
  const [permissions, setPermissions] = useState<StaffPermissions>(
    FALLBACK_ROLE_PERMS.RESTAURANT_STAFF
  );
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');

  const loadStaff = useCallback(async () => {
    try {
      const data = await managementService.getStaff();
      setStaff(data.staff);
      if (data.defaultPermissionsByRole) {
        setRoleDefaults(data.defaultPermissionsByRole);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load staff members.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setEmail('');
    setMobile('');
    setRole('RESTAURANT_STAFF');
    setPermissions(roleDefaults.RESTAURANT_STAFF);
    setIsActive(true);
    setNotes('');
  };

  const handleRoleChange = (nextRole: StaffRole) => {
    setRole(nextRole);
    if (!editingId) {
      setPermissions({ ...roleDefaults[nextRole] });
    }
  };

  const startEdit = (member: StaffMember) => {
    setFeedback('');
    setError('');
    setEditingId(member.id);
    setName(member.name);
    setEmail(member.email || '');
    setMobile(member.mobile || '');
    setRole(member.role);
    setPermissions({ ...roleDefaults[member.role], ...(member.permissions || {}) });
    setIsActive(member.isActive);
    setNotes(member.notes || '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim() || null,
        mobile: mobile.trim() || null,
        role,
        permissions,
        isActive,
        notes: notes.trim() || null,
      };
      if (editingId) {
        const res = await managementService.updateStaff(editingId, payload);
        setFeedback(res.message);
      } else {
        const res = await managementService.createStaff(payload);
        setFeedback(res.message);
      }
      resetForm();
      await loadStaff();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.details?.[0]?.message || err.message
          : 'Failed to save staff member.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member: StaffMember) => {
    setFeedback('');
    setError('');
    try {
      const res = await managementService.updateStaff(member.id, { isActive: !member.isActive });
      setFeedback(res.message);
      await loadStaff();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update staff status.');
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback('');
    setError('');
    try {
      const res = await managementService.deleteStaff(id);
      setFeedback(res.message);
      if (editingId === id) resetForm();
      await loadStaff();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to remove staff member.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Staff Management
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Add managers, cashiers, or restaurant staff and configure modular permissions. Optional
            for restaurants using Dinovo strictly as a digital menu.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(112, 123, 109, 0.16)',
            border: '1px solid var(--dinovo-powder-blue)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(191, 137, 127, 0.22)',
            border: '1px solid rgba(191, 137, 127, 0.55)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-xl bg-[#FBF8EC] p-5 space-y-4"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              {editingId ? 'Edit Staff Member' : 'Add Staff Member'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs underline cursor-pointer"
                style={{ color: 'var(--dinovo-slate-blue)' }}
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rohan Sharma"
              className="w-full rounded-xl px-3 py-2 text-sm"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as StaffRole)}
                className="w-full rounded-xl px-3 py-2 text-sm bg-[#FBF8EC]"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              >
                <option value="MANAGER">Manager</option>
                <option value="CASHIER">Cashier</option>
                <option value="RESTAURANT_STAFF">Restaurant Staff</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Mobile (Optional)</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="9876543210"
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Email (Optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@restaurant.in"
              className="w-full rounded-xl px-3 py-2 text-sm"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
              <ShieldCheck className="h-4 w-4" />
              Configurable Permissions
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {PERMISSION_LABELS.map((perm) => (
                <label key={perm.key} className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(permissions[perm.key])}
                    onChange={(e) =>
                      setPermissions((prev) => ({ ...prev, [perm.key]: e.target.checked }))
                    }
                  />
                  <span>{perm.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Shift / Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Morning counter, floor lead..."
              className="w-full rounded-xl px-3 py-2 text-sm"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <span>Active staff record</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Saving...' : editingId ? 'Save Staff Updates' : 'Add Staff Member'}
          </button>
        </form>

        <div
          className="lg:col-span-7 rounded-xl bg-[#FBF8EC] p-5 space-y-4"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              Team Directory ({staff.length})
            </h2>
          </div>

          {loading ? (
            <p className="text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
              Loading staff directory...
            </p>
          ) : staff.length === 0 ? (
            <div
              className="rounded-xl p-6 text-center text-xs"
              style={{ backgroundColor: 'var(--dinovo-surface)', color: 'var(--dinovo-slate-blue)' }}
            >
              No staff members added yet. Restaurants using manual QR menus do not need staff
              accounts unless delegating management tasks.
            </div>
          ) : (
            <div className="space-y-3">
              {staff.map((member) => {
                const enabledPerms = PERMISSION_LABELS.filter(
                  (p) => member.permissions?.[p.key]
                ).map((p) => p.label);
                return (
                  <div
                    key={member.id}
                    className="rounded-xl p-4 space-y-2"
                    style={{ border: '1px solid var(--dinovo-border)' }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                            {member.name}
                          </span>
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: 'rgba(112, 123, 109, 0.16)',
                              color: 'var(--dinovo-navy)',
                            }}
                          >
                            {member.role.replace('_', ' ')}
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: member.isActive
                                ? 'rgba(112, 123, 109, 0.16)'
                                : 'rgba(191, 137, 127, 0.22)',
                              color: member.isActive ? '#707B6D' : 'var(--dinovo-navy)',
                            }}
                          >
                            {member.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                          {[member.mobile, member.email, member.notes].filter(Boolean).join(' · ') ||
                            'No contact info provided'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(member)}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          style={{ border: '1px solid var(--dinovo-border)' }}
                          title={member.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {member.isActive ? (
                            <>
                              <UserX className="h-3.5 w-3.5" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              Activate
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(member)}
                          className="rounded-lg p-1.5 cursor-pointer"
                          style={{ border: '1px solid var(--dinovo-border)' }}
                          aria-label={`Edit ${member.name}`}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(member.id)}
                          className="rounded-lg p-1.5 cursor-pointer text-[#9E5D52]"
                          style={{ border: '1px solid var(--dinovo-border)' }}
                          aria-label={`Delete ${member.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {enabledPerms.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {enabledPerms.map((label) => (
                          <span
                            key={label}
                            className="rounded-md px-2 py-0.5 text-[10px]"
                            style={{
                              backgroundColor: 'var(--dinovo-surface)',
                              color: 'var(--dinovo-slate-blue)',
                            }}
                          >
                            {label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
