import React, { useState, useRef } from 'react';
import { Plus, Trash2, Edit3, Search, X, Upload, Image as ImageIcon, AlertCircle } from 'lucide-react';

function compressImageToDataUrl(file, maxDim = 640, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = ev.target?.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function MenuTab({
  menuItems,
  categories,
  theatres = [],
  isSuperAdmin = false,
  activeTheatreId = 'ALL',
  onChangeTheatreFilter,
  onToggleStock,
  onSaveItem,
  onDeleteItem
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [editingItem, setEditingItem] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const fileInputRef = useRef(null);

  const [formState, setFormState] = useState({
    theatre_id: activeTheatreId !== 'ALL' ? activeTheatreId : theatres[0]?.id || 1,
    name: '',
    category_id: 1,
    description: '',
    price: '',
    discount_price: '',
    image_url: '',
    is_veg: true,
    is_available: true,
    badge: ''
  });

  const openCreateModal = () => {
    setEditingItem(null);
    setPhotoError('');
    setFormState({
      theatre_id: activeTheatreId !== 'ALL' ? activeTheatreId : theatres[0]?.id || 1,
      name: '',
      category_id: categories.find((c) => c.slug !== 'all')?.id || categories[0]?.id || 1,
      description: '',
      price: '',
      discount_price: '',
      image_url: '',
      is_veg: true,
      is_available: true,
      badge: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setPhotoError('');
    setFormState({
      theatre_id: item.theatre_id || theatres[0]?.id || 1,
      name: item.name || '',
      category_id: item.category_id || 1,
      description: item.description || '',
      price: item.price || '',
      discount_price: item.discount_price || '',
      image_url: item.image_url || '',
      is_veg: item.is_veg !== false,
      is_available: item.is_available !== false,
      badge: item.badge || ''
    });
    setIsModalOpen(true);
  };

  const handlePhotoFileChange = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose a valid image file (PNG, JPG, WebP).');
      return;
    }
    setPhotoError('');
    setIsProcessingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setFormState((prev) => ({ ...prev, image_url: dataUrl }));
    } catch {
      setPhotoError('Could not process this image. Please try another photo.');
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSaveItem(formState, editingItem?.id);
    if (ok) setIsModalOpen(false);
  };

  const filtered = menuItems.filter((item) => {
    const matchesSearch =
      !searchTerm.trim() ||
      item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat =
      selectedCat === 'ALL' || String(item.category_id) === String(selectedCat);
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading">
            Cinema Menu & Dynamic Pricing
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Price, stock, and menu updates sync instantaneously with the customer website
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Menu Item</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 flex items-center gap-2.5 bg-white border border-slate-300 focus-within:border-[#E50914] rounded-xl px-3.5 py-2.5 shadow-sm">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search menu items..."
            className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 outline-none"
          />
        </div>

        {isSuperAdmin && theatres.length > 0 && (
          <select
            value={activeTheatreId}
            onChange={(e) => onChangeTheatreFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none shadow-sm"
          >
            <option value="ALL">All Theatres</option>
            {theatres.map((t) => (
              <option key={t.id} value={String(t.id)}>
                {t.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={selectedCat}
          onChange={(e) => setSelectedCat(e.target.value)}
          className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none shadow-sm"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4">Snack Item</th>
                {isSuperAdmin && <th className="p-4">Theatre</th>}
                <th className="p-4">Category</th>
                <th className="p-4">Price</th>
                <th className="p-4">Offer Price</th>
                <th className="p-4">Diet</th>
                <th className="p-4">Stock</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          item.image_url ||
                          'https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=150'
                        }
                        alt={item.name}
                        className="w-11 h-11 object-cover rounded-xl bg-slate-100 border border-slate-200 shrink-0"
                      />
                      <div>
                        <span className="font-extrabold text-slate-900 text-sm block">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-slate-500">{item.description}</span>
                      </div>
                    </div>
                  </td>
                  {isSuperAdmin && (
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-[#E50914] font-bold">
                        {item.theatre_name || `Theatre #${item.theatre_id}`}
                      </span>
                    </td>
                  )}
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-bold">
                      {item.category_name || 'Snacks'}
                    </span>
                  </td>
                  <td className="p-4 font-bold text-slate-900">₹{item.price}</td>
                  <td className="p-4">
                    {item.discount_price ? (
                      <span className="font-black text-amber-700 text-sm">
                        ₹{item.discount_price}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        item.is_veg !== false
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-50 text-[#E50914] border border-red-200'
                      }`}
                    >
                      {item.is_veg !== false ? 'VEG' : 'NON-VEG'}
                    </span>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => onToggleStock(item)}
                      className={`px-3 py-1 rounded-full text-[10px] font-black transition-colors cursor-pointer ${
                        item.is_available
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-red-50 text-[#E50914] border border-red-200 hover:bg-red-100'
                      }`}
                    >
                      {item.is_available ? 'IN STOCK' : 'SOLD OUT'}
                    </button>
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Edit Item"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-2 rounded-lg text-slate-500 hover:text-[#E50914] hover:bg-red-50 transition-colors cursor-pointer"
                        title="Delete Item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards View */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <img
                src={
                  item.image_url ||
                  'https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=150'
                }
                alt={item.name}
                className="w-14 h-14 object-cover rounded-xl bg-slate-100 border border-slate-200 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h4 className="font-extrabold text-slate-900 text-sm truncate">{item.name}</h4>
                <p className="text-[11px] text-slate-500 truncate">{item.description}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm font-black text-[#E50914]">
                    ₹{item.discount_price || item.price}
                  </span>
                  {item.discount_price && (
                    <span className="text-xs text-slate-400 line-through">₹{item.price}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onToggleStock(item)}
                className={`px-3 py-1 rounded-full text-[10px] font-black cursor-pointer ${
                  item.is_available
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-red-50 text-[#E50914] border border-red-200'
                }`}
              >
                {item.is_available ? 'IN STOCK' : 'SOLD OUT'}
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:text-amber-600 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:text-[#E50914] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Item Modal */}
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
                {editingItem ? 'Edit Snack Item' : 'Add New Cinema Snack'}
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
                  <label className="text-slate-700 font-bold block mb-1">Target Theatre</label>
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
                <label className="text-slate-700 font-bold block mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="e.g. Caramel Popcorn XL"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-bold block mb-1">Category</label>
                  <select
                    value={formState.category_id}
                    onChange={(e) => setFormState({ ...formState, category_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-700 font-bold block mb-1">
                    Portion / Description
                  </label>
                  <input
                    type="text"
                    value={formState.description}
                    onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                    placeholder="e.g. Medium (100 g)"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-bold block mb-1">Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={formState.price}
                    onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                    placeholder="250"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-700 font-bold block mb-1">
                    Offer Price (₹, optional)
                  </label>
                  <input
                    type="number"
                    value={formState.discount_price}
                    onChange={(e) =>
                      setFormState({ ...formState, discount_price: e.target.value })
                    }
                    placeholder="220"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-amber-700 font-bold outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Badge (optional)</label>
                <input
                  type="text"
                  value={formState.badge}
                  onChange={(e) => setFormState({ ...formState, badge: e.target.value })}
                  placeholder="BESTSELLER"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                />
              </div>

              {/* Local Photo Upload + Live Preview (Stored in DB) */}
              <div>
                <label className="text-slate-700 font-bold block mb-1.5">
                  Snack Photo (Upload from Device)
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handlePhotoFileChange(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                {photoError && (
                  <div className="mb-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[11px] font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
                    <span>{photoError}</span>
                  </div>
                )}

                {formState.image_url ? (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={formState.image_url}
                        alt="Snack preview"
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold text-slate-900 block">
                          Photo Ready for Database
                        </span>
                        <span className="text-[11px] text-slate-500 block">
                          Live preview — updates on customer menu
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-[11px] font-bold text-slate-800 cursor-pointer"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormState({ ...formState, image_url: '' })}
                        className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-[11px] font-bold text-[#E50914] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handlePhotoFileChange(e.dataTransfer.files?.[0]);
                    }}
                    className="border-2 border-dashed border-slate-300 hover:border-[#E50914] rounded-2xl p-5 text-center bg-slate-50 cursor-pointer transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto text-[#E50914] mb-2">
                      {isProcessingPhoto ? (
                        <Upload className="w-5 h-5 animate-bounce" />
                      ) : (
                        <ImageIcon className="w-5 h-5" />
                      )}
                    </div>
                    <p className="text-xs font-extrabold text-slate-800">
                      {isProcessingPhoto ? 'Processing photo...' : 'Click or drag & drop snack photo'}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      PNG, JPG or WebP from your computer • Saved directly in database
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-5 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.is_veg}
                    onChange={(e) => setFormState({ ...formState, is_veg: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span className="font-bold text-slate-700">Vegetarian</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.is_available}
                    onChange={(e) => setFormState({ ...formState, is_available: e.target.checked })}
                    className="w-4 h-4 accent-[#E50914]"
                  />
                  <span className="font-bold text-slate-700">Available In Stock</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-[#E50914] hover:bg-red-700 text-white font-black text-sm rounded-xl transition-all shadow-sm mt-2 cursor-pointer"
              >
                {editingItem ? 'Update Snack Item' : 'Save Snack Item'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
