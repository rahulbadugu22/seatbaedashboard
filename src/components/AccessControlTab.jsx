import React, { useState } from 'react';
import {
  ShieldCheck, UserPlus, Users, KeyRound, Edit3, Trash2,
  Building2, Check, X, Plus
} from 'lucide-react';

export const MODULE_DEFINITIONS = [
  { key: 'kds', label: 'Live KDS Orders', desc: 'Process incoming seat & counter orders' },
  { key: 'seat_map', label: 'Live Seat Map', desc: 'BookMyShow-style auditorium seat grid & live order monitor' },
  { key: 'qr', label: 'QR Stickers Hub', desc: 'Generate & print seat/counter QR codes' },
  { key: 'menu', label: 'Menu & Pricing', desc: 'Add/edit snacks, prices & stock status' },
  { key: 'screens', label: 'Screens & Halls', desc: 'Configure auditoriums & capacities' },
  { key: 'analytics', label: 'Sales & Analytics', desc: 'View revenue & top-selling reports' },
  { key: 'recharge', label: 'Recharge & Plan', desc: 'Manage theatre plan quota & Razorpay recharge' },
  { key: 'recharge_monitor', label: 'Recharge Monitor', desc: 'Super Admin monitor across all theatres & credits' },
  { key: 'settings', label: 'Settings', desc: 'Edit theatre profile, GST, delivery fees & plan rules' },
  { key: 'theatres', label: 'Theatres & Screens', desc: 'Onboard & monitor multiple theatres' },
  { key: 'theatre_intake', label: 'Theatre Data Form', desc: 'Super Admin data collection & Theatre ID provisioning' },
  { key: 'access_control', label: 'Access Control', desc: 'Manage users, roles & permissions' }
];

export default function AccessControlTab({
  currentUser,
  users,
  roles,
  theatres,
  onSaveUser,
  onToggleUserStatus,
  onDeleteUser,
  onSaveRole
}) {
  const [subTab, setSubTab] = useState('users');
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const [userForm, setUserForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role_id: '',
    theatre_id: '',
    custom_permissions: [],
    is_active: true
  });

  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({
    name: '',
    description: '',
    permissions: ['kds']
  });

  const availableRoles = currentUser.is_super_admin
    ? roles
    : roles.filter((r) => r.slug !== 'super_admin');

  const availableModules = currentUser.is_super_admin
    ? MODULE_DEFINITIONS
    : MODULE_DEFINITIONS.filter(
        (m) => m.key !== 'theatres' && m.key !== 'recharge_monitor' && m.key !== 'theatre_intake'
      );

  const theatreUserModules = MODULE_DEFINITIONS.filter(
    (m) => m.key !== 'theatres' && m.key !== 'recharge_monitor' && m.key !== 'theatre_intake'
  );

  const openCreateUser = () => {
    const defaultRole = availableRoles.find((r) => r.slug === 'theatre_admin') || availableRoles[0];
    setEditingUser(null);
    setUserForm({
      full_name: '',
      email: '',
      password: '',
      role_id: defaultRole?.id || '',
      theatre_id: currentUser.is_super_admin
        ? theatres[0]?.id || 1
        : currentUser.theatre_id,
      custom_permissions: defaultRole?.permissions || ['kds'],
      is_active: true
    });
    setIsUserModalOpen(true);
  };

  const openEditUser = (u) => {
    const effectivePerms = Array.isArray(u.custom_permissions)
      ? u.custom_permissions
      : Array.isArray(u.role_permissions)
      ? u.role_permissions
      : [];
    setEditingUser(u);
    setUserForm({
      full_name: u.full_name,
      email: u.email,
      password: '',
      role_id: u.role_id,
      theatre_id: u.theatre_id || '',
      custom_permissions: effectivePerms,
      is_active: u.is_active
    });
    setIsUserModalOpen(true);
  };

  const handleRoleChangeInUserForm = (newRoleId) => {
    const foundRole = roles.find((r) => String(r.id) === String(newRoleId));
    setUserForm((prev) => ({
      ...prev,
      role_id: newRoleId,
      theatre_id:
        foundRole?.slug === 'super_admin'
          ? ''
          : prev.theatre_id || theatres[0]?.id || currentUser.theatre_id || 1,
      custom_permissions: foundRole?.permissions || prev.custom_permissions
    }));
  };

  const toggleUserPerm = (key) => {
    setUserForm((prev) => {
      const exists = prev.custom_permissions.includes(key);
      return {
        ...prev,
        custom_permissions: exists
          ? prev.custom_permissions.filter((p) => p !== key)
          : [...prev.custom_permissions, key]
      };
    });
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSaveUser(userForm, editingUser?.id);
    if (ok) setIsUserModalOpen(false);
  };

  const openCreateRole = () => {
    setEditingRole(null);
    setRoleForm({ name: '', description: '', permissions: ['kds'] });
    setIsRoleModalOpen(true);
  };

  const openEditRole = (role) => {
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      description: role.description || '',
      permissions: Array.isArray(role.permissions) ? role.permissions : []
    });
    setIsRoleModalOpen(true);
  };

  const toggleRolePerm = (key) => {
    setRoleForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((p) => p !== key)
        : [...prev.permissions, key]
    }));
  };

  const handleRoleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSaveRole(roleForm, editingRole?.id);
    if (ok) setIsRoleModalOpen(false);
  };

  const selectedRoleObj = roles.find((r) => String(r.id) === String(userForm.role_id));
  const isSuperAdminRoleSelected = selectedRoleObj?.slug === 'super_admin';

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading">
            Access Control & Module Permissions
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Assign users to specific theatres and control which dashboard modules they can access
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex p-1 bg-slate-100 border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => setSubTab('users')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'users'
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Users ({users.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('roles')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'roles'
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Roles ({roles.length})</span>
            </button>
          </div>
        </div>
      </div>

      {subTab === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openCreateUser}
              className="px-4 py-2.5 bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Theatre User</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {users.map((u) => {
              const perms = Array.isArray(u.custom_permissions)
                ? u.custom_permissions
                : Array.isArray(u.role_permissions)
                ? u.role_permissions
                : [];
              const isSelf = u.id === currentUser.id;

              return (
                <div
                  key={u.id}
                  className={`bg-white border rounded-2xl p-5 space-y-4 shadow-sm ${
                    u.is_active ? 'border-slate-200' : 'border-red-200 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-black text-slate-900 font-heading truncate">
                          {u.full_name}
                        </h3>
                        <span
                          className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider border ${
                            u.role_slug === 'super_admin'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-red-50 text-[#E50914] border-red-200'
                          }`}
                        >
                          {u.role_name}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5 truncate">{u.email}</p>
                    </div>

                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => onToggleUserStatus(u)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 border ${
                        isSelf ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                      } ${
                        u.is_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-[#E50914] border-red-200'
                      }`}
                    >
                      {u.is_active ? 'ACTIVE' : 'DISABLED'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <Building2 className="w-4 h-4 text-[#E50914] shrink-0" />
                    <span className="text-slate-500">Assigned Theatre:</span>
                    <strong className="text-slate-900 truncate">
                      {u.theatre_id
                        ? u.theatre_name || `Theatre #${u.theatre_id}`
                        : 'All Theatres (Global)'}
                    </strong>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block mb-2">
                      Permitted Modules
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {perms.map((p) => {
                        const def = MODULE_DEFINITIONS.find((m) => m.key === p);
                        return (
                          <span
                            key={p}
                            className="px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700"
                          >
                            {def?.label || p}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openEditUser(u)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-amber-600" />
                      <span>Edit Permissions</span>
                    </button>
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => onDeleteUser(u.id)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-[#E50914] cursor-pointer"
                        title="Delete User"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'roles' && (
        <div className="space-y-4">
          {currentUser.is_super_admin && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={openCreateRole}
                className="px-4 py-2.5 bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Custom Role</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {roles.map((r) => {
              const perms = Array.isArray(r.permissions) ? r.permissions : [];
              return (
                <div
                  key={r.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[#E50914]" />
                        <h3 className="text-base font-black text-slate-900 font-heading">
                          {r.name}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{r.description}</p>
                    </div>
                    {currentUser.is_super_admin && (
                      <button
                        type="button"
                        onClick={() => openEditRole(r)}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-amber-600 cursor-pointer"
                        title="Edit Role Permissions"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                    {perms.map((p) => {
                      const def = MODULE_DEFINITIONS.find((m) => m.key === p);
                      return (
                        <span
                          key={p}
                          className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-700"
                        >
                          {def?.label || p}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CREATE / EDIT USER MODAL */}
      {isUserModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsUserModalOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-black text-slate-900 font-heading">
                {editingUser ? 'Edit User & Permissions' : 'Create Theatre User'}
              </h3>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUserSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-bold block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={userForm.full_name}
                    onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                    placeholder="e.g. Rahul Kitchen Manager"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-bold block mb-1">Login Email</label>
                  <input
                    type="email"
                    required
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    placeholder="staff@theatre.com"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">
                  {editingUser ? 'New Password (leave blank to keep current)' : 'Password'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-bold block mb-1">Role</label>
                  <select
                    value={userForm.role_id}
                    onChange={(e) => handleRoleChangeInUserForm(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                  >
                    {availableRoles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-700 font-bold block mb-1">Assign Theatre</label>
                  {isSuperAdminRoleSelected ? (
                    <div className="w-full bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-amber-800 font-bold">
                      All Theatres (Global Monitor)
                    </div>
                  ) : (
                    <select
                      required
                      disabled={!currentUser.is_super_admin}
                      value={userForm.theatre_id}
                      onChange={(e) => setUserForm({ ...userForm, theatre_id: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold outline-none disabled:opacity-70"
                    >
                      {theatres.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {!isSuperAdminRoleSelected && (
                <div className="pt-2 border-t border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-[#E50914] uppercase tracking-wider">
                      Module Permissions
                    </label>
                    <span className="text-[10px] text-slate-500">
                      Only checked modules appear for this user
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {theatreUserModules.map((mod) => {
                      const checked = userForm.custom_permissions.includes(mod.key);
                      return (
                        <button
                          type="button"
                          key={mod.key}
                          onClick={() => toggleUserPerm(mod.key)}
                          className={`text-left p-2.5 rounded-xl border flex items-start gap-2.5 transition-all cursor-pointer ${
                            checked
                              ? 'bg-red-50 border-red-300 text-slate-900'
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center mt-0.5 shrink-0 ${
                              checked
                                ? 'bg-[#E50914] text-white'
                                : 'bg-white border border-slate-300'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <div>
                            <span className="font-extrabold block text-[11px]">{mod.label}</span>
                            <span className="text-[10px] text-slate-500 leading-tight block">
                              {mod.desc}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 bg-[#E50914] hover:bg-red-700 text-white font-black text-sm rounded-xl shadow-sm cursor-pointer"
              >
                {editingUser ? 'Save User Changes' : 'Create User Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT ROLE MODAL */}
      {isRoleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsRoleModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-black text-slate-900 font-heading">
                {editingRole ? `Edit Role: ${editingRole.name}` : 'Create Custom Role'}
              </h3>
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRoleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-bold block mb-1">Role Name</label>
                <input
                  type="text"
                  required
                  value={roleForm.name}
                  onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                  placeholder="e.g. Floor Runner"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Description</label>
                <input
                  type="text"
                  value={roleForm.description}
                  onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                  placeholder="What can this role do?"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-[#E50914] uppercase tracking-wider block">
                  Default Module Permissions
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(editingRole?.slug === 'super_admin'
                    ? MODULE_DEFINITIONS
                    : theatreUserModules
                  ).map((mod) => {
                    const checked = roleForm.permissions.includes(mod.key);
                    return (
                      <button
                        type="button"
                        key={mod.key}
                        onClick={() => toggleRolePerm(mod.key)}
                        className={`text-left p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer ${
                          checked
                            ? 'bg-red-50 border-red-300 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-[#E50914] text-white'
                              : 'bg-white border border-slate-300'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span className="font-extrabold text-[11px]">{mod.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-[#E50914] hover:bg-red-700 text-white font-black text-sm rounded-xl shadow-sm cursor-pointer"
              >
                {editingRole ? 'Update Role' : 'Create Role'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
