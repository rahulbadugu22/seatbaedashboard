import React, { useState } from 'react';
import {
  Building2, Plus, Trash2, Eye, X, MapPin, Phone, AlertCircle, Edit3
} from 'lucide-react';
import {
  extractIndiaDigits,
  isValidIndia10Digits,
  formatIndiaPhone,
  handleNumericKeyDown
} from '../utils/phone';
import ScreensTab from './ScreensTab';

export default function TheatresTab({
  theatres,
  screens,
  activeTheatreId,
  onChangeTheatreFilter,
  onSelectTheatre,
  onCreateTheatre,
  onUpdateTheatre,
  onDeleteTheatre,
  onSaveScreen,
  onDeleteScreen,
  onSelectScreenForQr
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTheatre, setEditingTheatre] = useState(null);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    name: '',
    tagline: 'Powered by Seatbae',
    location: '',
    phone: '9876543210',
    gst_rate: 0,
    delivery_charge: 0,
    num_screens: 2,
    rows_per_screen: 8,
    seats_per_row: 15,
    screen_type: 'Dolby Atmos 7.1',
    seed_defaults: true
  });

  const openCreateModal = () => {
    setEditingTheatre(null);
    setFormError('');
    setForm({
      name: '',
      tagline: 'Powered by Seatbae',
      location: '',
      phone: '9876543210',
      gst_rate: 0,
      delivery_charge: 0,
      num_screens: 2,
      rows_per_screen: 8,
      seats_per_row: 15,
      screen_type: 'Dolby Atmos 7.1',
      seed_defaults: true
    });
    setIsModalOpen(true);
  };

  const openEditModal = (t) => {
    setEditingTheatre(t);
    setFormError('');
    setForm({
      id: t.id,
      name: t.name || '',
      tagline: t.tagline || 'Powered by Seatbae',
      location: t.location || '',
      phone: extractIndiaDigits(t.phone || '9876543210'),
      gst_rate: parseFloat(t.gst_rate || 0),
      delivery_charge: parseFloat(t.delivery_charge || 0),
      num_screens: t.screen_count || 2,
      rows_per_screen: 8,
      seats_per_row: 15,
      screen_type: 'Dolby Atmos 7.1',
      seed_defaults: false
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const digits = extractIndiaDigits(form.phone);
    if (!isValidIndia10Digits(digits)) {
      setFormError('Support Phone must be an exact 10-digit Indian number (+91).');
      return;
    }
    setFormError('');

    const payload = { ...form, phone: formatIndiaPhone(digits) };
    const ok = editingTheatre
      ? await onUpdateTheatre(payload)
      : await onCreateTheatre(payload);

    if (ok) {
      setIsModalOpen(false);
    }
  };

  const endRowLetter = String.fromCharCode(
    64 + Math.min(26, Math.max(1, parseInt(form.rows_per_screen || 1, 10)))
  );

  return (
    <div className="space-y-8">
      {/* Theatres Section */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading">
              Theatres & Multiplexes
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Onboard theatres with custom screen counts, edit theatre details, or monitor live
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Theatre</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {theatres.map((t) => {
            const isInspected = String(activeTheatreId) === String(t.id);
            return (
              <div
                key={t.id}
                className={`bg-white border rounded-2xl p-5 space-y-4 shadow-sm transition-all ${
                  isInspected ? 'border-[#E50914] ring-2 ring-red-100' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-[#E50914] shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-black text-slate-900 font-heading truncate">
                        {t.name}
                      </h3>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{t.location || 'Main Multiplex'}</span>
                      </span>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 shrink-0">
                    ID #{t.id}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <span className="text-[10px] text-slate-500 block">Screens</span>
                    <strong className="text-sm font-black text-slate-900 font-heading">
                      {t.screen_count ?? 0}
                    </strong>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <span className="text-[10px] text-slate-500 block">Orders</span>
                    <strong className="text-sm font-black text-slate-900 font-heading">
                      {t.order_count ?? 0}
                    </strong>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <span className="text-[10px] text-slate-500 block">Revenue</span>
                    <strong className="text-sm font-black text-[#E50914] font-heading">
                      ₹{t.total_revenue ?? 0}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span className="flex items-center gap-1 font-medium">
                    <Phone className="w-3 h-3" />
                    <span>{t.phone || '—'}</span>
                  </span>
                  <span className="font-semibold">
                    GST {t.gst_rate || 0}% • Fee ₹{t.delivery_charge || 0}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onSelectTheatre(String(t.id))}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-900 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#E50914]" />
                    <span>{isInspected ? 'Monitoring' : 'Monitor'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(t)}
                    className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-amber-600 transition-colors cursor-pointer"
                    title="Edit Theatre Settings"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {t.id !== 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteTheatre(t.id)}
                      className="p-2.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-[#E50914] transition-colors cursor-pointer"
                      title="Delete Theatre"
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

      {/* Unified Screens & Auditoriums Section right underneath */}
      <ScreensTab
        screens={screens}
        theatres={theatres}
        isSuperAdmin
        activeTheatreId={activeTheatreId}
        onChangeTheatreFilter={onChangeTheatreFilter}
        onSaveScreen={onSaveScreen}
        onDeleteScreen={onDeleteScreen}
        onSelectScreenForQr={onSelectScreenForQr}
      />

      {/* Add / Edit Theatre Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-black text-slate-900 font-heading">
                {editingTheatre ? `Edit ${editingTheatre.name}` : 'Onboard New Theatre'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#E50914] shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="text-slate-700 font-bold block mb-1">Theatre Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. PVR Phoenix Cinema"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-bold block mb-1">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="City / Mall Complex"
                    className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-bold block mb-1">
                    Support Phone (+91 India)
                  </label>
                  <div className="flex items-center bg-slate-50 border border-slate-300 focus-within:border-[#E50914] rounded-xl overflow-hidden">
                    <span className="px-2.5 py-2.5 bg-slate-100 border-r border-slate-300 text-slate-800 font-extrabold shrink-0">
                      🇮🇳 +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={extractIndiaDigits(form.phone)}
                      onKeyDown={handleNumericKeyDown}
                      onChange={(e) => {
                        setFormError('');
                        setForm({ ...form, phone: extractIndiaDigits(e.target.value) });
                      }}
                      placeholder="10-digit number"
                      className="flex-1 min-w-0 bg-transparent px-2.5 py-2.5 text-slate-900 font-bold tracking-wider outline-none"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    {extractIndiaDigits(form.phone).length}/10 digits (numbers only)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-bold block mb-1">GST Rate (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.gst_rate}
                    onChange={(e) =>
                      setForm({ ...form, gst_rate: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-bold block mb-1">
                    Delivery Charge (₹)
                  </label>
                  <input
                    type="number"
                    value={form.delivery_charge}
                    onChange={(e) =>
                      setForm({ ...form, delivery_charge: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                  />
                </div>
              </div>

              {!editingTheatre && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#E50914] block">
                    Initial Screens Configuration
                  </span>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="text-slate-600 font-bold block mb-1">Screens (1–20)</label>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={form.num_screens}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            num_screens: Math.min(20, Math.max(1, parseInt(e.target.value, 10) || 1))
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded-xl p-2 text-slate-900 font-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-bold block mb-1">Rows (A–Z)</label>
                      <input
                        type="number"
                        min="1"
                        max="26"
                        value={form.rows_per_screen}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            rows_per_screen: Math.min(
                              26,
                              Math.max(1, parseInt(e.target.value, 10) || 1)
                            )
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded-xl p-2 text-slate-900 font-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-bold block mb-1">Seats / Row (1–100)</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={form.seats_per_row}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            seats_per_row: Math.min(
                              100,
                              Math.max(1, parseInt(e.target.value, 10) || 1)
                            )
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded-xl p-2 text-slate-900 font-bold outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-600 font-bold block mb-1">Screen Format</label>
                    <input
                      type="text"
                      value={form.screen_type}
                      onChange={(e) => setForm({ ...form, screen_type: e.target.value })}
                      placeholder="Dolby Atmos 7.1"
                      className="w-full bg-white border border-slate-300 rounded-xl p-2 text-slate-900 outline-none"
                    />
                  </div>

                  <p className="text-[11px] text-slate-600 font-semibold">
                    Creates <strong>{form.num_screens} screens</strong> (Screen 1–{form.num_screens}),
                    each with <strong>Rows A–{endRowLetter}</strong> ×{' '}
                    <strong>{form.seats_per_row} seats</strong> ({form.rows_per_screen * form.seats_per_row}{' '}
                    seats/screen).
                  </p>

                  <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.seed_defaults}
                      onChange={(e) => setForm({ ...form, seed_defaults: e.target.checked })}
                      className="w-4 h-4 accent-[#E50914]"
                    />
                    <span className="text-slate-700 font-semibold">
                      Also clone starter cinema snack menu
                    </span>
                  </label>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 bg-[#E50914] hover:bg-red-700 text-white font-black text-sm rounded-xl shadow-sm cursor-pointer"
              >
                {editingTheatre ? 'Save Theatre Details' : 'Create Theatre'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
