import React, { useState, useMemo } from 'react';
import {
  ClipboardList, Plus, CheckCircle2, History, Search, Building2,
  MapPin, Phone, Mail, Layers, ShieldCheck, Edit3, Trash2,
  Eye, X, AlertCircle, Save, Sparkles, Lock
} from 'lucide-react';
import {
  extractIndiaDigits,
  isValidIndia10Digits,
  formatIndiaPhone,
  handleNumericKeyDown
} from '../utils/phone';

const ASSIGNABLE_MODULES = [
  { key: 'kds', label: 'Live KDS Orders' },
  { key: 'seat_map', label: 'Live Seat Map' },
  { key: 'qr', label: 'QR Stickers Hub' },
  { key: 'menu', label: 'Menu & Pricing' },
  { key: 'screens', label: 'Screens & Halls' },
  { key: 'analytics', label: 'Sales & Analytics' },
  { key: 'recharge', label: 'Recharge & Plan' },
  { key: 'access_control', label: 'Access Control' },
  { key: 'settings', label: 'Settings' }
];

const DEFAULT_MODULES = ['kds', 'seat_map', 'qr', 'menu', 'screens', 'analytics', 'recharge', 'settings', 'access_control'];

function makeDefaultScreens(count = 2, rows = 8, perRow = 15, format = 'Dolby Atmos 7.1') {
  return Array.from({ length: count }, (_, i) => ({
    name: `Screen ${i + 1}`,
    screen_type: format,
    total_rows: rows,
    seats_per_row: perRow
  }));
}

export default function TheatreIntakeTab({
  records = [],
  rechargePlans = [],
  onSaveIntake,
  onProvisionIntake,
  onDeleteIntake,
  onOpenTheatresTab
}) {
  const [subTab, setSubTab] = useState('form'); // 'form' | 'history'
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Quick Uniform Setup state
  const [screenCountInput, setScreenCountInput] = useState(2);
  const [createAdminUser, setCreateAdminUser] = useState(true);
  const [adminPassword, setAdminPassword] = useState('');

  const [form, setForm] = useState({
    theatre_name: '',
    tagline: 'Powered by Seatbae',
    location: '',
    gstin: '',
    contact_person: '',
    contact_phone: '',
    contact_email: '',
    gst_rate: 0,
    delivery_charge: 0,
    preferred_plan_id: rechargePlans[0]?.id ? String(rechargePlans[0].id) : '',
    screens_config: makeDefaultScreens(2, 8, 15),
    assigned_modules: DEFAULT_MODULES,
    seed_defaults: true,
    notes: ''
  });

  // History view state
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('ALL');
  const [viewingRecord, setViewingRecord] = useState(null);
  const [provisionModalRecord, setProvisionModalRecord] = useState(null);
  const [provisionCreateLogin, setProvisionCreateLogin] = useState(true);
  const [provisionPassword, setProvisionPassword] = useState('');
  const [isProvisioning, setIsProvisioning] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setFormError('');
    setScreenCountInput(2);
    setAdminPassword('');
    setForm({
      theatre_name: '',
      tagline: 'Powered by Seatbae',
      location: '',
      gstin: '',
      contact_person: '',
      contact_phone: '',
      contact_email: '',
      gst_rate: 0,
      delivery_charge: 0,
      preferred_plan_id: rechargePlans[0]?.id ? String(rechargePlans[0].id) : '',
      screens_config: makeDefaultScreens(2, 8, 15),
      assigned_modules: DEFAULT_MODULES,
      seed_defaults: true,
      notes: ''
    });
  };

  const handleScreenCountChange = (nextCountRaw) => {
    const count = Math.min(20, Math.max(1, parseInt(nextCountRaw, 10) || 1));
    setScreenCountInput(count);
    setForm((prev) => {
      const current = Array.isArray(prev.screens_config) ? prev.screens_config : [];
      if (count > current.length) {
        const extra = Array.from({ length: count - current.length }, (_, idx) => ({
          name: `Screen ${current.length + idx + 1}`,
          screen_type: current[0]?.screen_type || 'Dolby Atmos 7.1',
          total_rows: current[0]?.total_rows || 8,
          seats_per_row: current[0]?.seats_per_row || 15
        }));
        return { ...prev, screens_config: [...current, ...extra] };
      }
      return { ...prev, screens_config: current.slice(0, count) };
    });
  };

  const updateScreenField = (idx, key, val) => {
    setForm((prev) => {
      const next = [...prev.screens_config];
      next[idx] = { ...next[idx], [key]: val };
      return { ...prev, screens_config: next };
    });
  };

  const toggleModule = (modKey) => {
    setForm((prev) => {
      const exists = prev.assigned_modules.includes(modKey);
      return {
        ...prev,
        assigned_modules: exists
          ? prev.assigned_modules.filter((m) => m !== modKey)
          : [...prev.assigned_modules, modKey]
      };
    });
  };

  const phoneDigits = extractIndiaDigits(form.contact_phone);
  const grandTotalSeats = form.screens_config.reduce(
    (sum, s) => sum + (parseInt(s.total_rows || 1, 10) * parseInt(s.seats_per_row || 1, 10)),
    0
  );

  const validateAndBuildPayload = (onboardNow = false) => {
    if (!form.theatre_name.trim()) {
      setFormError('Theatre Name is required.');
      return null;
    }
    if (!form.location.trim()) {
      setFormError('Location / City is required.');
      return null;
    }
    if (!form.contact_person.trim()) {
      setFormError('Owner / Contact Person name is required.');
      return null;
    }
    if (!isValidIndia10Digits(phoneDigits)) {
      setFormError('Contact Phone must be an exact 10-digit Indian number (+91).');
      return null;
    }
    if (onboardNow && createAdminUser && form.contact_email.trim() && adminPassword.trim().length < 6) {
      setFormError('Please enter an Admin Password (min 6 characters) to create login credentials.');
      return null;
    }
    if (onboardNow && createAdminUser && !form.contact_email.trim()) {
      setFormError('Owner / Admin Email is required when "Create Admin Login Account" is checked.');
      return null;
    }

    setFormError('');
    const planObj = rechargePlans.find((p) => String(p.id) === String(form.preferred_plan_id));
    return {
      theatre_name: form.theatre_name.trim(),
      tagline: form.tagline.trim() || 'Powered by Seatbae',
      location: form.location.trim(),
      gstin: form.gstin.trim().toUpperCase(),
      contact_person: form.contact_person.trim(),
      contact_phone: formatIndiaPhone(phoneDigits),
      contact_email: form.contact_email.trim().toLowerCase(),
      gst_rate: parseFloat(form.gst_rate || 0) || 0,
      delivery_charge: parseFloat(form.delivery_charge || 0) || 0,
      preferred_plan_id: form.preferred_plan_id ? parseInt(form.preferred_plan_id, 10) : null,
      preferred_plan_name: planObj?.name || '',
      screens_config: form.screens_config,
      assigned_modules: form.assigned_modules,
      seed_defaults: form.seed_defaults,
      notes: form.notes.trim(),
      onboard_now: onboardNow,
      create_admin_user: onboardNow ? createAdminUser : false,
      admin_password: onboardNow && createAdminUser ? adminPassword.trim() : undefined
    };
  };

  const handleSaveSubmit = async (onboardNow = false) => {
    const payload = validateAndBuildPayload(onboardNow);
    if (!payload || isSaving) return;
    setIsSaving(true);
    try {
      const ok = await onSaveIntake(payload, editingId);
      if (ok) {
        resetForm();
        setSubTab('history');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const loadRecordIntoForm = (rec) => {
    const scList =
      Array.isArray(rec.screens_config) && rec.screens_config.length > 0
        ? rec.screens_config
        : makeDefaultScreens(2, 8, 15);
    setEditingId(rec.id);
    setFormError('');
    setScreenCountInput(scList.length);
    setForm({
      theatre_name: rec.theatre_name || '',
      tagline: rec.tagline || 'Powered by Seatbae',
      location: rec.location || '',
      gstin: rec.gstin || '',
      contact_person: rec.contact_person || '',
      contact_phone: extractIndiaDigits(rec.contact_phone || ''),
      contact_email: rec.contact_email || '',
      gst_rate: rec.gst_rate ?? 0,
      delivery_charge: rec.delivery_charge ?? 0,
      preferred_plan_id: rec.preferred_plan_id ? String(rec.preferred_plan_id) : '',
      screens_config: scList,
      assigned_modules: Array.isArray(rec.assigned_modules) ? rec.assigned_modules : DEFAULT_MODULES,
      seed_defaults: rec.seed_defaults !== false,
      notes: rec.notes || ''
    });
    setSubTab('form');
  };

  const handleConfirmProvision = async (e) => {
    e.preventDefault();
    if (!provisionModalRecord || isProvisioning) return;
    if (
      provisionCreateLogin &&
      provisionModalRecord.contact_email &&
      provisionPassword.trim().length < 6
    ) {
      return;
    }
    setIsProvisioning(true);
    try {
      const ok = await onProvisionIntake(provisionModalRecord.id, {
        create_admin_user: Boolean(provisionCreateLogin && provisionModalRecord.contact_email),
        admin_password: provisionPassword.trim()
      });
      if (ok) {
        setProvisionModalRecord(null);
        setProvisionPassword('');
      }
    } finally {
      setIsProvisioning(false);
    }
  };

  const collectedCount = records.filter((r) => r.status !== 'ONBOARDED').length;
  const onboardedCount = records.filter((r) => r.status === 'ONBOARDED').length;

  const filteredRecords = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return records.filter((r) => {
      const matchesStatus = historyStatusFilter === 'ALL' || r.status === historyStatusFilter;
      const matchesSearch =
        !q ||
        r.theatre_name?.toLowerCase().includes(q) ||
        r.location?.toLowerCase().includes(q) ||
        r.contact_person?.toLowerCase().includes(q) ||
        r.contact_phone?.toLowerCase().includes(q) ||
        r.contact_email?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [records, historySearch, historyStatusFilter]);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-[#E50914] shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading">
              Theatre Data Collection &amp; Onboarding
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Collect theatre layout, owner contact, screen/row/seat specs &amp; modules — save history and generate Theatre IDs cleanly
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setSubTab('form')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'form'
                ? 'bg-[#E50914] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{editingId ? 'Edit Collected Form' : 'Data Collection Form'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'history'
                ? 'bg-[#E50914] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Saved History ({records.length})</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: DATA COLLECTION FORM */}
      {subTab === 'form' && (
        <div className="space-y-6">
          {formError && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2 shadow-xs">
              <AlertCircle className="w-4 h-4 text-[#E50914] shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {editingId && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-950">
              <span>Editing saved theatre intake record #{editingId}</span>
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 cursor-pointer"
              >
                Cancel Edit &amp; Start New
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
            {/* Left 2 Cols: Business Details + Per-Screen Config */}
            <div className="xl:col-span-2 space-y-6">
              {/* Card 1: Theatre & Owner Details */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 text-xs shadow-sm">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Building2 className="w-4 h-4 text-[#E50914]" />
                  <h3 className="text-sm font-black text-slate-900 font-heading">
                    1. Theatre &amp; Owner Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-slate-700 font-bold block mb-1">Theatre Name *</label>
                    <input
                      type="text"
                      value={form.theatre_name}
                      onChange={(e) => setForm({ ...form, theatre_name: e.target.value })}
                      placeholder="e.g. PVR Phoenix Cinema"
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-700 font-bold block mb-1">Location / City &amp; Address *</label>
                    <input
                      type="text"
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      placeholder="e.g. Lower Parel, Mumbai"
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-semibold outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-700 font-bold block mb-1">Owner / Contact Person *</label>
                    <input
                      type="text"
                      value={form.contact_person}
                      onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-semibold outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-700 font-bold block mb-1">
                      Owner Mobile (+91 India) *
                    </label>
                    <div className="flex items-center bg-slate-50 border border-slate-300 focus-within:border-[#E50914] rounded-xl overflow-hidden">
                      <span className="px-2.5 py-2.5 bg-slate-100 border-r border-slate-300 text-slate-800 font-extrabold shrink-0">
                        🇮🇳 +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={phoneDigits}
                        onKeyDown={handleNumericKeyDown}
                        onChange={(e) => {
                          setFormError('');
                          setForm({ ...form, contact_phone: extractIndiaDigits(e.target.value) });
                        }}
                        placeholder="10-digit mobile"
                        className="flex-1 min-w-0 bg-transparent px-2.5 py-2.5 text-slate-900 font-bold tracking-wider outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-700 font-bold block mb-1">
                      Owner / Admin Email (Dashboard Login)
                    </label>
                    <input
                      type="email"
                      value={form.contact_email}
                      onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                      placeholder="owner@cinema.com"
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-700 font-bold block mb-1">GSTIN / Registration No (Optional)</label>
                    <input
                      type="text"
                      value={form.gstin}
                      onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                      placeholder="e.g. 36AABCS1429B1ZB"
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-mono outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: Screens, Rows & Seats Configuration */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 text-xs shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#E50914]" />
                    <h3 className="text-sm font-black text-slate-900 font-heading">
                      2. Auditoriums, Screens, Rows (A–Z) &amp; Seats
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="font-bold text-slate-600">Total Screens:</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={screenCountInput}
                      onChange={(e) => handleScreenCountChange(e.target.value)}
                      className="w-16 bg-slate-50 border border-slate-300 rounded-xl p-2 text-center font-black text-slate-900 outline-none"
                    />
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-black">
                      {grandTotalSeats} Total Seats
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {form.screens_config.map((sc, idx) => {
                    const rowsNum = Math.min(26, Math.max(1, parseInt(sc.total_rows || 1, 10)));
                    const perRowNum = Math.min(100, Math.max(1, parseInt(sc.seats_per_row || 1, 10)));
                    const endLetter = String.fromCharCode(64 + rowsNum);
                    return (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                      >
                        <div className="sm:col-span-3">
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                            Screen Name
                          </label>
                          <input
                            type="text"
                            value={sc.name}
                            onChange={(e) => updateScreenField(idx, 'name', e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg p-2 font-bold text-slate-900 outline-none"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                            Format / Sound
                          </label>
                          <input
                            type="text"
                            value={sc.screen_type}
                            onChange={(e) => updateScreenField(idx, 'screen_type', e.target.value)}
                            placeholder="Dolby Atmos 7.1"
                            className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-900 outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                            Rows (A–{endLetter})
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="26"
                            value={sc.total_rows}
                            onChange={(e) =>
                              updateScreenField(
                                idx,
                                'total_rows',
                                Math.min(26, Math.max(1, parseInt(e.target.value, 10) || 1))
                              )
                            }
                            className="w-full bg-white border border-slate-300 rounded-lg p-2 font-black text-slate-900 outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                            Seats/Row (1–100)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="100"
                            value={sc.seats_per_row}
                            onChange={(e) =>
                              updateScreenField(
                                idx,
                                'seats_per_row',
                                Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 1))
                              )
                            }
                            className="w-full bg-white border border-slate-300 rounded-lg p-2 font-black text-slate-900 outline-none"
                          />
                        </div>
                        <div className="sm:col-span-1 text-right">
                          <span className="text-[10px] font-bold text-slate-400 block">Cap.</span>
                          <strong className="text-xs font-black text-[#E50914]">
                            {rowsNum * perRowNum}
                          </strong>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Col: Modules, Billing, Notes & Save/Onboard */}
            <div className="space-y-6">
              {/* Card 3: Charges & Plan */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-xs shadow-sm">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <ShieldCheck className="w-4 h-4 text-[#E50914]" />
                  <h3 className="text-sm font-black text-slate-900 font-heading">
                    3. Modules, Pricing &amp; Taxes
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-700 font-bold block mb-1">GST Tax (%)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.gst_rate}
                      onChange={(e) =>
                        setForm({ ...form, gst_rate: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-bold text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-slate-700 font-bold block mb-1">Delivery Fee (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.delivery_charge}
                      onChange={(e) =>
                        setForm({ ...form, delivery_charge: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-bold text-slate-900 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-700 font-bold block mb-1">
                    Preferred Recharge Plan
                  </label>
                  <select
                    value={form.preferred_plan_id}
                    onChange={(e) => setForm({ ...form, preferred_plan_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-bold text-slate-900 outline-none cursor-pointer"
                  >
                    <option value="">Decide Later</option>
                    {rechargePlans.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.name} — ₹{Math.round(p.price).toLocaleString('en-IN')} ({p.commission_percent}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-700 font-bold">Modules to Assign</label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          assigned_modules:
                            form.assigned_modules.length === ASSIGNABLE_MODULES.length
                              ? []
                              : ASSIGNABLE_MODULES.map((m) => m.key)
                        })
                      }
                      className="text-[11px] font-extrabold text-[#E50914] cursor-pointer"
                    >
                      {form.assigned_modules.length === ASSIGNABLE_MODULES.length
                        ? 'Clear All'
                        : 'Select All'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {ASSIGNABLE_MODULES.map((mod) => {
                      const checked = form.assigned_modules.includes(mod.key);
                      return (
                        <button
                          key={mod.key}
                          type="button"
                          onClick={() => toggleModule(mod.key)}
                          className={`px-3 py-2 rounded-xl border text-left font-bold flex items-center justify-between cursor-pointer transition-colors ${
                            checked
                              ? 'bg-red-50 border-red-300 text-slate-900'
                              : 'bg-slate-50 border-slate-200 text-slate-500'
                          }`}
                        >
                          <span>{mod.label}</span>
                          {checked && <CheckCircle2 className="w-3.5 h-3.5 text-[#E50914]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-slate-700 font-bold block mb-1">Onboarding Notes</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Standees requested, show timings, special notes..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none resize-none"
                  />
                </div>

                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.seed_defaults}
                    onChange={(e) => setForm({ ...form, seed_defaults: e.target.checked })}
                    className="rounded border-slate-300 text-[#E50914]"
                  />
                  <span>Initialize starter cinema snack menu</span>
                </label>

                {!editingId && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <label className="flex items-center gap-2 font-extrabold text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={createAdminUser}
                        onChange={(e) => setCreateAdminUser(e.target.checked)}
                        className="rounded border-slate-300 text-[#E50914]"
                      />
                      <span>Create Theatre Admin Login when provisioning</span>
                    </label>
                    {createAdminUser && (
                      <div className="flex items-center bg-white border border-slate-300 rounded-xl px-2.5">
                        <Lock className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
                        <input
                          type="password"
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          placeholder="Initial Login Password (min 6 chars)"
                          className="w-full py-2 text-xs text-slate-900 outline-none"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSaveSubmit(false)}
                    className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>
                      {isSaving
                        ? 'Saving...'
                        : editingId
                        ? 'Update Collected Record'
                        : 'Save Data to History'}
                    </span>
                  </button>

                  {!editingId && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveSubmit(true)}
                      className="w-full py-3 rounded-xl bg-[#E50914] hover:bg-red-700 disabled:opacity-60 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Save &amp; Create Theatre ID Now</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SAVED DATA COLLECTION HISTORY */}
      {subTab === 'history' && (
        <div className="space-y-5">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Total Collected Forms
              </span>
              <span className="text-2xl font-black text-slate-900 font-heading mt-1 block">
                {records.length}
              </span>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Pending Onboarding (Collected)
              </span>
              <span className="text-2xl font-black text-amber-600 font-heading mt-1 block">
                {collectedCount}
              </span>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Onboarded (Theatre ID Created)
              </span>
              <span className="text-2xl font-black text-emerald-600 font-heading mt-1 block">
                {onboardedCount}
              </span>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'ALL', label: `All (${records.length})` },
                { id: 'COLLECTED', label: `Collected (${collectedCount})` },
                { id: 'ONBOARDED', label: `Onboarded (${onboardedCount})` }
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setHistoryStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    historyStatusFilter === st.id
                      ? 'bg-[#E50914] text-white border-[#E50914]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search theatre, owner, city, phone..."
                className="w-full bg-transparent text-xs text-slate-900 outline-none"
              />
            </div>
          </div>

          {/* History Table */}
          {filteredRecords.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-xs text-slate-500 shadow-sm">
              <ClipboardList className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-black text-slate-900 font-heading">
                No collected theatre records found
              </p>
              <p className="mt-1">Submit the Data Collection Form to save theatre details here.</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4">Theatre &amp; Location</th>
                      <th className="py-3 px-4">Owner Contact</th>
                      <th className="py-3 px-4">Screens &amp; Seats</th>
                      <th className="py-3 px-4">Modules &amp; Plan</th>
                      <th className="py-3 px-4">Status / Theatre ID</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecords.map((rec) => {
                      const scList = Array.isArray(rec.screens_config) ? rec.screens_config : [];
                      const cap = scList.reduce(
                        (s, item) =>
                          s + parseInt(item.total_rows || 0, 10) * parseInt(item.seats_per_row || 0, 10),
                        0
                      );
                      const isOnboarded = rec.status === 'ONBOARDED' && rec.created_theatre_id;

                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4">
                            <p className="font-black text-slate-900">{rec.theatre_name}</p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 text-[#E50914]" />
                              <span>{rec.location}</span>
                            </p>
                            {rec.gstin && (
                              <span className="text-[10px] font-mono text-slate-500 block mt-0.5">
                                GSTIN: {rec.gstin}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900">{rec.contact_person}</p>
                            <p className="text-[11px] text-slate-600">{rec.contact_phone}</p>
                            {rec.contact_email && (
                              <p className="text-[11px] text-slate-500">{rec.contact_email}</p>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-black text-slate-900 block">
                              {scList.length} Screen(s) • {cap} Seats
                            </span>
                            <span className="text-[10px] text-slate-500 block">
                              {scList
                                .slice(0, 2)
                                .map((s) => `${s.name} (${s.total_rows}×${s.seats_per_row})`)
                                .join(', ')}
                              {scList.length > 2 ? ` +${scList.length - 2} more` : ''}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-800 block">
                              {Array.isArray(rec.assigned_modules) ? rec.assigned_modules.length : 0} modules
                            </span>
                            {rec.preferred_plan_name && (
                              <span className="text-[10px] text-emerald-700 font-bold block">
                                Plan: {rec.preferred_plan_name}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {isOnboarded ? (
                              <div>
                                <span className="inline-flex px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  THEATRE ID #{rec.created_theatre_id}
                                </span>
                                <span className="text-[10px] text-slate-500 block mt-1">
                                  Onboarded
                                </span>
                              </div>
                            ) : (
                              <div>
                                <span className="inline-flex px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-300">
                                  COLLECTED
                                </span>
                                <span className="text-[10px] text-slate-500 block mt-1">
                                  {new Date(rec.created_at).toLocaleDateString('en-IN')}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingRecord(rec)}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              title="View Complete Collected Data"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {!isOnboarded && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => loadRecordIntoForm(rec)}
                                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                                  title="Edit Record"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProvisionCreateLogin(Boolean(rec.contact_email));
                                    setProvisionPassword('');
                                    setProvisionModalRecord(rec);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-[11px] cursor-pointer"
                                >
                                  Create Theatre ID
                                </button>
                              </>
                            )}
                            {isOnboarded && onOpenTheatresTab && (
                              <button
                                type="button"
                                onClick={onOpenTheatresTab}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-extrabold text-[11px] cursor-pointer"
                              >
                                Open Theatres
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteIntake?.(rec.id)}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-[#E50914] cursor-pointer"
                              title="Delete History Record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* View Full Collected Data Modal */}
      {viewingRecord && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setViewingRecord(null)}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 space-y-4 text-xs shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900 font-heading">
                  {viewingRecord.theatre_name}
                </h3>
                <p className="text-slate-500">{viewingRecord.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-1.5">
              <p><strong>Contact Person:</strong> {viewingRecord.contact_person}</p>
              <p><strong>Mobile:</strong> {viewingRecord.contact_phone}</p>
              {viewingRecord.contact_email && <p><strong>Email:</strong> {viewingRecord.contact_email}</p>}
              {viewingRecord.gstin && <p><strong>GSTIN:</strong> {viewingRecord.gstin}</p>}
              <p><strong>GST / Delivery:</strong> {viewingRecord.gst_rate}% / ₹{viewingRecord.delivery_charge}</p>
              {viewingRecord.preferred_plan_name && (
                <p><strong>Preferred Plan:</strong> {viewingRecord.preferred_plan_name}</p>
              )}
              {viewingRecord.created_theatre_id && (
                <p className="text-emerald-700 font-black">
                  Assigned Theatre ID: #{viewingRecord.created_theatre_id}
                </p>
              )}
            </div>

            <div>
              <span className="font-black text-slate-800 block mb-1.5">Screens Configured:</span>
              <div className="space-y-1.5">
                {(viewingRecord.screens_config || []).map((sc, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <span className="font-bold text-slate-900">
                      {sc.name} ({sc.screen_type})
                    </span>
                    <span className="font-black text-[#E50914]">
                      {sc.total_rows} Rows × {sc.seats_per_row} Seats ={' '}
                      {sc.total_rows * sc.seats_per_row} Seats
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <span className="font-black text-slate-800 block mb-1.5">Assigned Modules:</span>
              <div className="flex flex-wrap gap-1.5">
                {(viewingRecord.assigned_modules || []).map((m) => (
                  <span
                    key={m}
                    className="px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-[#E50914] font-extrabold text-[10px]"
                  >
                    {ASSIGNABLE_MODULES.find((am) => am.key === m)?.label || m}
                  </span>
                ))}
              </div>
            </div>

            {viewingRecord.notes && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                <strong>Notes:</strong> {viewingRecord.notes}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Provision Theatre ID Confirmation Modal */}
      {provisionModalRecord && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setProvisionModalRecord(null)}
        >
          <form
            onSubmit={handleConfirmProvision}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 font-heading">
                  Create Theatre ID &amp; Provision
                </h3>
                <p className="text-slate-500 mt-0.5">
                  Theatre: <strong className="text-slate-800">{provisionModalRecord.theatre_name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProvisionModalRecord(null)}
                className="p-2 rounded-xl bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <p>
                <strong>Screens:</strong> {(provisionModalRecord.screens_config || []).length} screen(s)
              </p>
              <p>
                <strong>Modules:</strong> {(provisionModalRecord.assigned_modules || []).length} selected
              </p>
              {provisionModalRecord.contact_email && (
                <p>
                  <strong>Admin Email:</strong> {provisionModalRecord.contact_email}
                </p>
              )}
            </div>

            {provisionModalRecord.contact_email && (
              <div className="space-y-2">
                <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={provisionCreateLogin}
                    onChange={(e) => setProvisionCreateLogin(e.target.checked)}
                    className="rounded border-slate-300 text-[#E50914]"
                  />
                  <span>Create Theatre Admin login user automatically</span>
                </label>

                {provisionCreateLogin && (
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={provisionPassword}
                    onChange={(e) => setProvisionPassword(e.target.value)}
                    placeholder="Enter login password (min 6 characters)"
                    className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 outline-none"
                  />
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setProvisionModalRecord(null)}
                className="py-3 rounded-xl bg-slate-100 hover:bg-slate-200 font-extrabold text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isProvisioning}
                className="py-3 rounded-xl bg-[#E50914] hover:bg-red-700 text-white font-black shadow-sm cursor-pointer"
              >
                {isProvisioning ? 'Creating...' : 'Create Theatre ID'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
