import React, { useState } from 'react';
import { Plus, QrCode, X, Edit3, Trash2, Building2 } from 'lucide-react';

export default function ScreensTab({
  screens,
  theatres = [],
  isSuperAdmin = false,
  activeTheatreId = 'ALL',
  onChangeTheatreFilter,
  onSaveScreen,
  onDeleteScreen,
  onSelectScreenForQr
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingScreen, setEditingScreen] = useState(null);
  const [formState, setFormState] = useState({
    theatre_id: activeTheatreId !== 'ALL' ? activeTheatreId : theatres[0]?.id || 1,
    name: '',
    screen_type: 'Dolby Atmos 7.1',
    total_rows: 10,
    seats_per_row: 15
  });

  const openCreateModal = () => {
    setEditingScreen(null);
    setFormState({
      theatre_id: activeTheatreId !== 'ALL' ? activeTheatreId : theatres[0]?.id || 1,
      name: '',
      screen_type: 'Dolby Atmos 7.1',
      total_rows: 10,
      seats_per_row: 15
    });
    setIsModalOpen(true);
  };

  const openEditModal = (sc) => {
    const rows = Math.max(1, parseInt(sc.total_rows || 10, 10));
    const seatsPerRow = Math.max(1, Math.round(parseInt(sc.total_seats || 150, 10) / rows));
    setEditingScreen(sc);
    setFormState({
      theatre_id: sc.theatre_id || theatres[0]?.id || 1,
      name: sc.name || '',
      screen_type: sc.screen_type || 'Dolby Atmos 7.1',
      total_rows: rows,
      seats_per_row: seatsPerRow
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const totalRows = Math.min(26, Math.max(1, parseInt(formState.total_rows, 10) || 8));
    const seatsPerRow = Math.min(100, Math.max(1, parseInt(formState.seats_per_row, 10) || 15));
    const ok = await onSaveScreen(
      {
        theatre_id: formState.theatre_id,
        name: formState.name,
        screen_type: formState.screen_type,
        total_rows: totalRows,
        total_seats: totalRows * seatsPerRow
      },
      editingScreen?.id
    );
    if (ok) setIsModalOpen(false);
  };

  const lastRowLetter = String.fromCharCode(
    64 + Math.min(26, Math.max(1, parseInt(formState.total_rows || 1, 10)))
  );
  const computedTotalSeats =
    (parseInt(formState.total_rows, 10) || 1) * (parseInt(formState.seats_per_row, 10) || 1);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading">
            Auditoriums & Screen Layouts
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure screens, row alphabets (A–Z), and seat numbers per theatre
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {isSuperAdmin && theatres.length > 0 && onChangeTheatreFilter && (
            <select
              value={activeTheatreId}
              onChange={(e) => onChangeTheatreFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none"
            >
              <option value="ALL">All Theatres</option>
              {theatres.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Screen</span>
          </button>
        </div>
      </div>

      {screens.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 text-xs shadow-sm">
          No screens configured for this filter. Click <strong>Add New Screen</strong> to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {screens.map((sc) => {
            const rows = Math.max(1, parseInt(sc.total_rows || 10, 10));
            const seatsPerRow = Math.max(1, Math.round(parseInt(sc.total_seats || 150, 10) / rows));
            const endLetter = String.fromCharCode(64 + Math.min(26, rows));

            return (
              <div
                key={sc.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-base font-black text-slate-900 font-heading block truncate">
                      {sc.name}
                    </span>
                    {sc.theatre_name && (
                      <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                        <Building2 className="w-3 h-3 text-[#E50914] shrink-0" />
                        <span className="truncate">{sc.theatre_name}</span>
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] bg-red-50 text-[#E50914] border border-red-200 px-2.5 py-1 rounded-full font-bold shrink-0">
                    {sc.screen_type}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs text-slate-500 pt-3 border-t border-slate-100">
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <span className="block text-[11px]">Rows (A–{endLetter})</span>
                    <strong className="text-slate-900 block font-heading text-base mt-0.5">
                      {rows} Rows
                    </strong>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <span className="block text-[11px]">{seatsPerRow} / row</span>
                    <strong className="text-slate-900 block font-heading text-base mt-0.5">
                      {sc.total_seats || rows * seatsPerRow} Seats
                    </strong>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectScreenForQr(sc)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-900 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <QrCode className="w-4 h-4 text-[#E50914]" />
                    <span>QR Stickers</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(sc)}
                    className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-amber-600 cursor-pointer"
                    title="Edit Screen"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteScreen(sc.id)}
                    className="p-2.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-[#E50914] cursor-pointer"
                    title="Delete Screen"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Screen Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-black text-slate-900 font-heading">
                {editingScreen ? 'Edit Auditorium Screen' : 'Add New Auditorium'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              {isSuperAdmin && theatres.length > 0 && (
                <div>
                  <label className="text-slate-700 font-bold block mb-1">
                    Assign to Theatre
                  </label>
                  <select
                    value={formState.theatre_id}
                    onChange={(e) => setFormState({ ...formState, theatre_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                  >
                    {theatres.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-slate-700 font-bold block mb-1">Screen Name</label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="e.g. Screen 4"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Screen Format</label>
                <input
                  type="text"
                  value={formState.screen_type}
                  onChange={(e) => setFormState({ ...formState, screen_type: e.target.value })}
                  placeholder="e.g. Dolby Atmos 7.1"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-bold block mb-1">
                    Total Rows (1–26)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="26"
                    value={formState.total_rows}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        total_rows: Math.min(26, Math.max(1, parseInt(e.target.value, 10) || 1))
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-bold block mb-1">
                    Seats Per Row (1–100)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formState.seats_per_row}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        seats_per_row: Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 1))
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 font-semibold">
                Layout Preview: <strong className="text-slate-900">Rows A–{lastRowLetter}</strong> •{' '}
                <strong className="text-slate-900">{formState.seats_per_row} seats/row</strong> ={' '}
                <strong className="text-[#E50914]">{computedTotalSeats} Total Seats</strong>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-[#E50914] hover:bg-red-700 text-white font-black text-sm rounded-xl shadow-sm cursor-pointer"
              >
                {editingScreen ? 'Save Screen Changes' : 'Create Screen'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
