import React, { useEffect, useState } from 'react';
import {
  Sparkles, Download, ExternalLink, Printer, History, QrCode,
  Trash2, Search, Building2, Palette, Type, Plus, RotateCcw, X
} from 'lucide-react';
import {
  downloadStickerCardPng,
  normalizeStickerDesign,
  resolveStickerTemplate
} from '../utils/stickerCanvas';
import ConfirmModal from './ConfirmModal';

const COLOR_SWATCHES = [
  '#E50914',
  '#0B1117',
  '#F5C518',
  '#2563EB',
  '#16A34A',
  '#7C3AED',
  '#EA580C',
  '#FFFFFF',
  '#475569'
];

function CircleColorPicker({ label, value, onChange }) {
  const safeHex = /^#[0-9A-Fa-f]{6}$/.test(value || '') ? value : '#000000';
  return (
    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold text-slate-800">{label}</span>
        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">
          {safeHex}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {COLOR_SWATCHES.map((hex) => {
          const selected = safeHex.toUpperCase() === hex.toUpperCase();
          return (
            <button
              key={hex}
              type="button"
              onClick={() => onChange(hex)}
              title={hex}
              className={`w-6 h-6 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                hex === '#FFFFFF' ? 'border-slate-300' : 'border-black/15'
              } ${selected ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : ''}`}
              style={{ backgroundColor: hex }}
            />
          );
        })}

        {/* Circular Custom Full-Spectrum Color Wheel */}
        <label
          title="Pick any custom colour"
          className="relative w-6 h-6 rounded-full cursor-pointer p-0.5 flex items-center justify-center border border-slate-300 hover:scale-110 transition-transform"
          style={{
            background:
              'conic-gradient(#E50914, #F5C518, #16A34A, #2563EB, #7C3AED, #E50914)'
          }}
        >
          <span
            className="w-3 h-3 rounded-full border border-white shadow-xs"
            style={{ backgroundColor: safeHex }}
          />
          <input
            type="color"
            value={safeHex}
            onChange={(e) => onChange(e.target.value)}
            className="sr-only"
          />
        </label>
      </div>
    </div>
  );
}

const COLOR_CONTROLS = [
  { key: 'cardBgColor', label: 'Sticker Card Background' },
  { key: 'borderColor', label: 'Outer Border Circle / Frame' },
  { key: 'headerTitleColor', label: 'Theatre / Title Text' },
  { key: 'headerTaglineColor', label: 'Tagline Text' },
  { key: 'qrColor', label: 'QR Code Pattern Color' },
  { key: 'qrBgColor', label: 'QR Box Background' },
  { key: 'badgeBgColor', label: 'Bottom Badge Background' },
  { key: 'badgePrimaryTextColor', label: 'Badge Top Text Color' },
  { key: 'badgeSecondaryTextColor', label: 'Badge Main Text Color' },
  { key: 'footerTextColor', label: 'Footer Text Lines Color' }
];

export default function QrHubTab({
  theatreInfo,
  theatres = [],
  isSuperAdmin = false,
  activeTheatreId = 'ALL',
  onChangeTheatreFilter,
  selectedQrTheatreId,
  onSelectQrTheatreId,
  screens,
  qrType,
  setQrType,
  selectedScreen,
  setSelectedScreen,
  selectedRow,
  setSelectedRow,
  selectedSeatNum,
  setSelectedSeatNum,
  seatsPerRow,
  setSeatsPerRow,
  selectedRowBatch,
  setSelectedRowBatch,
  singleQrPreview,
  batchQrStickers,
  isGeneratingBatch,
  onGenerateBatch,
  onSaveSingleQrToHistory,
  qrHistory = [],
  onRefreshQrHistory,
  onDeleteQrHistory,
  onPrintStickers,
  stickerDesign,
  onUpdateStickerDesign,
  onResetStickerDesign
}) {
  const [subTab, setSubTab] = useState('generator'); // 'generator' | 'history'
  const [configSection, setConfigSection] = useState('layout'); // 'layout' | 'design'
  const [historySearch, setHistorySearch] = useState('');
  const [historyTypeFilter, setHistoryTypeFilter] = useState('ALL');
  const [isDownloadingPng, setIsDownloadingPng] = useState(false);

  // Confirmation popups
  const [confirmGenerateMode, setConfirmGenerateMode] = useState(null); // 'single' | 'batch' | null
  const [confirmPrintMode, setConfirmPrintMode] = useState(null); // 'single' | 'batch' | null
  const [printSingleOnly, setPrintSingleOnly] = useState(false);

  const activeDesign = normalizeStickerDesign(stickerDesign, qrType);

  const screenOptions = screens.length > 0 ? screens : [];
  const activeScreenObj =
    screenOptions.find((s) => s.name === selectedScreen) || screenOptions[0];

  const dynamicRowCount = Math.min(26, Math.max(1, parseInt(activeScreenObj?.total_rows || 8, 10)));
  const dynamicRows = Array.from({ length: dynamicRowCount }, (_, i) =>
    String.fromCharCode(65 + i)
  );

  const computedSeatsPerRow = Math.min(
    100,
    Math.max(
      1,
      Math.round(parseInt(activeScreenObj?.total_seats || 120, 10) / dynamicRowCount)
    )
  );

  useEffect(() => {
    const firstRow = selectedRowBatch[0] || dynamicRows[0] || 'A';
    if (selectedRow !== firstRow) {
      setSelectedRow(firstRow);
    }
    if (selectedSeatNum !== '1') {
      setSelectedSeatNum('1');
    }
  }, [selectedRowBatch, dynamicRows]);

  useEffect(() => {
    setSeatsPerRow(computedSeatsPerRow);
    setSelectedRowBatch(dynamicRows);
  }, [activeScreenObj?.id, dynamicRowCount, computedSeatsPerRow]);

  const toggleRowSelection = (rowLetter) => {
    setSelectedRowBatch((prev) =>
      prev.includes(rowLetter) ? prev.filter((r) => r !== rowLetter) : [...prev, rowLetter]
    );
  };

  const handleDownloadDesignedPng = async (stickerObj) => {
    if (!stickerObj) return;
    setIsDownloadingPng(true);
    try {
      await downloadStickerCardPng(stickerObj);
    } finally {
      setIsDownloadingPng(false);
    }
  };

  const triggerActualPrint = (mode) => {
    if (mode === 'single') {
      setPrintSingleOnly(true);
      setTimeout(() => {
        onPrintStickers();
        setTimeout(() => setPrintSingleOnly(false), 400);
      }, 80);
    } else {
      setPrintSingleOnly(false);
      onPrintStickers();
    }
  };

  const filteredHistory = qrHistory.filter((item) => {
    const matchesTheatre =
      !isSuperAdmin ||
      activeTheatreId === 'ALL' ||
      String(item.theatre_id) === String(activeTheatreId);
    const matchesType =
      historyTypeFilter === 'ALL' || item.sticker_type === historyTypeFilter;
    const term = historySearch.trim().toLowerCase();
    const matchesSearch =
      !term ||
      item.screen_name?.toLowerCase().includes(term) ||
      item.row_label?.toLowerCase().includes(term) ||
      item.seat_number?.toLowerCase().includes(term) ||
      item.theatre_name?.toLowerCase().includes(term);
    return matchesTheatre && matchesType && matchesSearch;
  });

  // Resolved preview texts
  const previewTokens = {
    theatreName: singleQrPreview?.theatreName || theatreInfo.name || 'Seatbae Cinema',
    screen: singleQrPreview?.screen || selectedScreen || 'Screen 1',
    row: singleQrPreview?.row || `Row ${selectedRow}`,
    seat: singleQrPreview?.seat || `Seat ${selectedSeatNum}`
  };
  const resolvedHeaderTitle = resolveStickerTemplate(activeDesign.headerTitle, previewTokens).trim();
  const resolvedHeaderTagline = resolveStickerTemplate(activeDesign.headerTagline, previewTokens).trim();
  const resolvedBadgeTop = resolveStickerTemplate(activeDesign.badgeTopText, previewTokens).trim();
  const resolvedBadgeMain = resolveStickerTemplate(activeDesign.badgeMainText, previewTokens).trim();
  const resolvedFooterLines = (activeDesign.footerLines || [])
    .map((line) => resolveStickerTemplate(line, previewTokens).trim())
    .filter(Boolean);

  const handleFooterLineChange = (idx, nextText) => {
    onUpdateStickerDesign?.((prev) => {
      const current = normalizeStickerDesign(prev, qrType);
      const nextLines = [...current.footerLines];
      nextLines[idx] = nextText;
      return { ...current, footerLines: nextLines };
    });
  };

  const handleAddFooterLine = () => {
    onUpdateStickerDesign?.((prev) => {
      const current = normalizeStickerDesign(prev, qrType);
      return { ...current, footerLines: [...current.footerLines, 'Custom Sticker Line'] };
    });
  };

  const handleDeleteFooterLine = (idx) => {
    onUpdateStickerDesign?.((prev) => {
      const current = normalizeStickerDesign(prev, qrType);
      return {
        ...current,
        footerLines: current.footerLines.filter((_, i) => i !== idx)
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading">
            Cinema Seat &amp; Counter QR Sticker Hub
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate, customize colours &amp; texts, download designed cards, print, and browse history for{' '}
            <strong className="text-slate-900">
              {subTab === 'history' && isSuperAdmin && activeTheatreId === 'ALL'
                ? 'All Theatres'
                : subTab === 'history' && isSuperAdmin
                ? theatres.find((t) => String(t.id) === String(activeTheatreId))?.name ||
                  theatreInfo.name
                : theatreInfo.name}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex p-1 bg-slate-100 border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => setSubTab('generator')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'generator'
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Generator &amp; Studio</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab('history');
                onRefreshQrHistory?.();
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'history'
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>QR History ({qrHistory.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* SUB-TAB 1: GENERATOR, CUSTOMIZER & LIVE PREVIEW              */}
      {/* ============================================================ */}
      {subTab === 'generator' && (
        <>
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="flex p-1 bg-white border border-slate-200 rounded-xl shadow-xs">
              <button
                type="button"
                onClick={() => setQrType('seat')}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  qrType === 'seat'
                    ? 'bg-[#E50914] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                1. Seat QR Stickers
              </button>
              <button
                type="button"
                onClick={() => setQrType('counter')}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  qrType === 'counter'
                    ? 'bg-[#E50914] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                2. Counter Standee QR
              </button>
            </div>

            <div className="flex p-1 bg-white border border-slate-200 rounded-xl shadow-xs">
              <button
                type="button"
                onClick={() => setConfigSection('layout')}
                className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  configSection === 'layout'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Setup &amp; Generate</span>
              </button>
              <button
                type="button"
                onClick={() => setConfigSection('design')}
                className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  configSection === 'design'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Customize Colors &amp; Texts</span>
              </button>
            </div>
          </div>

          {/* Controls + Live Sticker Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Config / Customizer */}
            <div className="no-print lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
              {configSection === 'layout' ? (
                <>
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#E50914] font-heading">
                    Sticker Configuration
                  </h3>

                  {isSuperAdmin && theatres.length > 0 && (
                    <div>
                      <label className="text-xs text-slate-700 font-bold block mb-1.5">
                        Select Theatre
                      </label>
                      <select
                        value={selectedQrTheatreId}
                        onChange={(e) => onSelectQrTheatreId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none"
                      >
                        {theatres.map((t) => (
                          <option key={t.id} value={String(t.id)}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {qrType === 'seat' ? (
                    screenOptions.length === 0 ? (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-1.5 text-xs">
                        <p className="font-extrabold text-[#E50914]">
                          No screens configured for {theatreInfo.name}
                        </p>
                        <p className="text-slate-600 leading-relaxed">
                          Add auditorium screens for this theatre first, or switch to{' '}
                          <strong>Counter Standee QR</strong>.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div>
                          <label className="text-xs text-slate-700 font-bold block mb-1.5">
                            Screen / Auditorium ({screenOptions.length} available)
                          </label>
                          <select
                            value={selectedScreen}
                            onChange={(e) => setSelectedScreen(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none"
                          >
                            {screenOptions.map((sc) => (
                              <option key={sc.id || sc.name} value={sc.name}>
                                {sc.name} ({sc.screen_type} • {sc.total_rows || 8} rows,{' '}
                                {sc.total_seats || 120} seats)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="pt-3 border-t border-slate-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-slate-900">
                              Rows &amp; Seats QR Generator
                            </span>
                            <div className="flex items-center gap-2 text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() => setSelectedRowBatch(dynamicRows)}
                                className="text-[#E50914] hover:underline cursor-pointer"
                              >
                                Select All
                              </button>
                              <span className="text-slate-300">|</span>
                              <button
                                type="button"
                                onClick={() => setSelectedRowBatch([])}
                                className="text-slate-500 hover:underline cursor-pointer"
                              >
                                Clear
                              </button>
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] text-slate-600 font-semibold block mb-1.5">
                              Select Row Alphabets:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {dynamicRows.map((r) => {
                                const active = selectedRowBatch.includes(r);
                                return (
                                  <button
                                    key={r}
                                    type="button"
                                    onClick={() => toggleRowSelection(r)}
                                    className={`w-8 h-8 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                      active
                                        ? 'bg-[#E50914] text-white shadow-sm'
                                        : 'bg-slate-100 text-slate-600 border border-slate-200 hover:text-slate-900'
                                    }`}
                                  >
                                    {r}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] text-slate-600 font-semibold block mb-1.5">
                              Seats Per Row (1–100):
                            </span>
                            <input
                              type="number"
                              min="1"
                              max="100"
                              value={seatsPerRow}
                              onChange={(e) =>
                                setSeatsPerRow(
                                  Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 1))
                                )
                              }
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 outline-none"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => setConfirmGenerateMode('batch')}
                            disabled={isGeneratingBatch || selectedRowBatch.length === 0}
                            className="w-full py-3 bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>
                              {isGeneratingBatch
                                ? 'Generating Stickers...'
                                : `Generate ${selectedRowBatch.length * seatsPerRow} Stickers`}
                            </span>
                          </button>
                        </div>
                      </>
                    )
                  ) : (
                    <div className="space-y-4">
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs">
                        <p className="font-extrabold text-amber-800">
                          ⚡ Dynamic Counter Standee Sticker
                        </p>
                        <p className="text-slate-600 leading-relaxed">
                          Place this QR at the lobby snack counter or theatre entrance. Guests who scan
                          it can pick their seat dynamically or select Express Counter Pickup.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmGenerateMode('single')}
                        className="w-full py-3 bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>Generate &amp; Save Counter Standee QR</span>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                /* CUSTOMIZE DESIGN: CIRCLE COLOR PICKERS + ADD / EDIT / DELETE TEXTS */
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-widest text-[#E50914] font-heading">
                      {qrType === 'counter' ? 'Counter Standee Design' : 'Seat Sticker Design'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onResetStickerDesign?.()}
                      className="text-[11px] font-bold text-slate-500 hover:text-[#E50914] flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset Default</span>
                    </button>
                  </div>

                  {/* Logo Toggle */}
                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer">
                    <span>Show Seatbae Logo Circle</span>
                    <input
                      type="checkbox"
                      checked={Boolean(activeDesign.showLogo)}
                      onChange={(e) =>
                        onUpdateStickerDesign?.((prev) => ({
                          ...normalizeStickerDesign(prev, qrType),
                          showLogo: e.target.checked
                        }))
                      }
                      className="rounded border-slate-300 text-[#E50914]"
                    />
                  </label>

                  {/* Circular Color Pickers */}
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {COLOR_CONTROLS.map((ctrl) => (
                      <CircleColorPicker
                        key={ctrl.key}
                        label={ctrl.label}
                        value={activeDesign[ctrl.key]}
                        onChange={(nextHex) =>
                          onUpdateStickerDesign?.((prev) => ({
                            ...normalizeStickerDesign(prev, qrType),
                            [ctrl.key]: nextHex
                          }))
                        }
                      />
                    ))}
                  </div>

                  {/* Editable Header / Badge Texts + Clear/Delete */}
                  <div className="pt-3 border-t border-slate-200 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-slate-900 flex items-center gap-1.5">
                        <Type className="w-3.5 h-3.5 text-[#E50914]" />
                        <span>Custom Texts (Edit or Clear)</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        Tokens: {'{theatre}'}, {'{screen}'}, {'{row}'}, {'{seat}'}
                      </span>
                    </div>

                    {[
                      { key: 'headerTitle', label: 'Header Title', placeholder: '{theatre}' },
                      { key: 'headerTagline', label: 'Header Tagline', placeholder: 'POWERED BY SEATBAE' },
                      {
                        key: 'badgeTopText',
                        label: 'Bottom Badge Top Line',
                        placeholder: qrType === 'counter' ? 'EXPRESS COUNTER STANDEE' : '{screen}'
                      },
                      {
                        key: 'badgeMainText',
                        label: 'Bottom Badge Main Line',
                        placeholder: qrType === 'counter' ? 'Select Seat or Counter Pickup' : '{row} • {seat}'
                      }
                    ].map((field) => (
                      <div key={field.key}>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">
                          {field.label}
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={activeDesign[field.key] ?? ''}
                            onChange={(e) =>
                              onUpdateStickerDesign?.((prev) => ({
                                ...normalizeStickerDesign(prev, qrType),
                                [field.key]: e.target.value
                              }))
                            }
                            placeholder={field.placeholder}
                            className="flex-1 bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl px-3 py-2 text-xs font-bold text-slate-900 outline-none"
                          />
                          {activeDesign[field.key] && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateStickerDesign?.((prev) => ({
                                  ...normalizeStickerDesign(prev, qrType),
                                  [field.key]: ''
                                }))
                              }
                              className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-[#E50914] cursor-pointer"
                              title="Remove text line"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Dynamic Add / Edit / Delete Footer Lines */}
                    <div className="pt-2 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-700">
                          Footer Text Lines ({activeDesign.footerLines.length})
                        </span>
                        <button
                          type="button"
                          onClick={handleAddFooterLine}
                          className="px-2.5 py-1 rounded-lg bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Line</span>
                        </button>
                      </div>

                      {activeDesign.footerLines.map((line, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={line}
                            onChange={(e) => handleFooterLineChange(idx, e.target.value)}
                            placeholder="Enter custom footer text"
                            className="flex-1 bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleDeleteFooterLine(idx)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-[#E50914] cursor-pointer"
                            title="Delete text line"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Live Sticker Preview */}
            <div
              className={`lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center shadow-sm ${
                printSingleOnly ? '' : 'no-print'
              }`}
            >
              <span className="no-print text-[11px] uppercase tracking-widest text-slate-500 font-bold mb-5 text-center">
                Live Physical Sticker Preview
              </span>

              {singleQrPreview ? (
                <>
                  <div
                    className="w-72 rounded-3xl p-5 shadow-xl border-4 text-center flex flex-col items-center qr-sticker-item"
                    style={{
                      backgroundColor: activeDesign.cardBgColor,
                      borderColor: activeDesign.borderColor
                    }}
                  >
                    {(activeDesign.showLogo || resolvedHeaderTitle || resolvedHeaderTagline) && (
                      <div className="flex items-center gap-2 mb-2.5">
                        {activeDesign.showLogo && (
                          <img
                            src="/seatbae-logo.svg"
                            alt="Seatbae"
                            className="w-8 h-8 rounded-full shrink-0 border border-slate-200"
                          />
                        )}
                        {(resolvedHeaderTitle || resolvedHeaderTagline) && (
                          <div className={activeDesign.showLogo ? 'text-left leading-tight' : 'text-center leading-tight'}>
                            {resolvedHeaderTitle && (
                              <span
                                className="text-xs font-black block"
                                style={{ color: activeDesign.headerTitleColor }}
                              >
                                {resolvedHeaderTitle}
                              </span>
                            )}
                            {resolvedHeaderTagline && (
                              <span
                                className="text-[10px] font-extrabold tracking-wider uppercase block"
                                style={{ color: activeDesign.headerTaglineColor }}
                              >
                                {resolvedHeaderTagline}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div
                      className="p-2 border-2 border-slate-200 rounded-2xl shadow-inner my-1.5"
                      style={{ backgroundColor: activeDesign.qrBgColor }}
                    >
                      <img
                        src={singleQrPreview.qrDataUrl}
                        alt="QR Code"
                        className="w-44 h-44 object-contain mx-auto"
                      />
                    </div>

                    {(resolvedBadgeTop || resolvedBadgeMain) && (
                      <div
                        className="w-full mt-2 py-2 px-3 rounded-xl shadow"
                        style={{ backgroundColor: activeDesign.badgeBgColor }}
                      >
                        {resolvedBadgeTop && (
                          <span
                            className="text-[10px] font-black tracking-widest uppercase block"
                            style={{ color: activeDesign.badgePrimaryTextColor }}
                          >
                            {resolvedBadgeTop}
                          </span>
                        )}
                        {resolvedBadgeMain && (
                          <span
                            className="text-sm font-black tracking-wider block mt-0.5"
                            style={{ color: activeDesign.badgeSecondaryTextColor }}
                          >
                            {resolvedBadgeMain}
                          </span>
                        )}
                      </div>
                    )}

                    {resolvedFooterLines.length > 0 && (
                      <div className="mt-2 space-y-0.5">
                        {resolvedFooterLines.map((line, i) => (
                          <p
                            key={i}
                            className="text-[10px] font-bold leading-snug"
                            style={{ color: activeDesign.footerTextColor }}
                          >
                            {line}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="no-print flex flex-wrap items-center justify-center gap-2.5 mt-6">
                    <button
                      type="button"
                      disabled={isDownloadingPng}
                      onClick={() =>
                        handleDownloadDesignedPng({
                          theatreName: singleQrPreview.theatreName || theatreInfo.name,
                          type: qrType,
                          screen: singleQrPreview.screen,
                          row: singleQrPreview.row,
                          seat: singleQrPreview.seat,
                          targetUrl: singleQrPreview.targetUrl,
                          qrDataUrl: singleQrPreview.qrDataUrl,
                          designConfig: activeDesign
                        })
                      }
                      className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-900 rounded-xl text-xs font-bold flex items-center gap-2 border border-slate-300 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-4 h-4 text-[#E50914]" />
                      <span>
                        {isDownloadingPng ? 'Rendering Card...' : 'Download Designed Sticker'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmPrintMode('single')}
                      className="px-4 py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl text-xs font-black flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Card</span>
                    </button>

                    <a
                      href={singleQrPreview.targetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2.5 bg-[#E50914] hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Test Scan URL</span>
                    </a>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  Add a screen for this theatre or select Counter Standee QR to preview sticker.
                </div>
              )}
            </div>
          </div>

          {/* Batch Printable Sheet */}
          {batchQrStickers.length > 0 && !printSingleOnly && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-black text-slate-900 font-heading">
                    Generated Sticker Sheet ({batchQrStickers.length} Stickers)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Print directly on A4 sticker paper for physical seat installation
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmPrintMode('batch')}
                  className="px-5 py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Sticker Sheet</span>
                </button>
              </div>

              <div className="print-grid grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-[520px] overflow-y-auto p-1">
                {batchQrStickers.map((stk, idx) => {
                  const stkDesign = normalizeStickerDesign(stk.designConfig || activeDesign, 'seat');
                  const stkTokens = {
                    theatreName: stk.theatreName || theatreInfo.name,
                    screen: stk.screen,
                    row: stk.row,
                    seat: stk.seat
                  };
                  const stkTitle = resolveStickerTemplate(stkDesign.headerTitle, stkTokens).trim();
                  const stkTop = resolveStickerTemplate(stkDesign.badgeTopText, stkTokens).trim();
                  const stkMain = resolveStickerTemplate(stkDesign.badgeMainText, stkTokens).trim();
                  const stkFooter = (stkDesign.footerLines || [])
                    .map((l) => resolveStickerTemplate(l, stkTokens).trim())
                    .filter(Boolean);

                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl border-2 text-center flex flex-col items-center shadow-sm qr-sticker-item"
                      style={{
                        backgroundColor: stkDesign.cardBgColor,
                        borderColor: stkDesign.borderColor
                      }}
                    >
                      {(stkDesign.showLogo || stkTitle) && (
                        <div className="flex items-center gap-1.5 mb-1">
                          {stkDesign.showLogo && (
                            <img src="/seatbae-logo.svg" alt="Seatbae" className="w-4 h-4 rounded-full" />
                          )}
                          {stkTitle && (
                            <span
                              className="text-[9px] font-black truncate max-w-[110px]"
                              style={{ color: stkDesign.headerTitleColor }}
                            >
                              {stkTitle}
                            </span>
                          )}
                        </div>
                      )}
                      <div
                        className="p-1 rounded-lg"
                        style={{ backgroundColor: stkDesign.qrBgColor }}
                      >
                        <img src={stk.qrDataUrl} alt="QR" className="w-24 h-24 object-contain" />
                      </div>
                      {(stkTop || stkMain) && (
                        <div
                          className="px-2 py-1 rounded-md w-full mt-1"
                          style={{ backgroundColor: stkDesign.badgeBgColor }}
                        >
                          {stkTop && (
                            <span
                              className="text-[9px] font-black uppercase block leading-tight"
                              style={{ color: stkDesign.badgePrimaryTextColor }}
                            >
                              {stkTop}
                            </span>
                          )}
                          {stkMain && (
                            <span
                              className="text-[11px] font-black tracking-wider block leading-tight"
                              style={{ color: stkDesign.badgeSecondaryTextColor }}
                            >
                              {stkMain}
                            </span>
                          )}
                        </div>
                      )}
                      {stkFooter.map((line, fIdx) => (
                        <span
                          key={fIdx}
                          className="text-[7px] mt-0.5 font-semibold leading-tight"
                          style={{ color: stkDesign.footerTextColor }}
                        >
                          {line}
                        </span>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* SUB-TAB 2: GENERATED QR HISTORY                              */}
      {/* ============================================================ */}
      {subTab === 'history' && (
        <div className="no-print space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 flex items-center gap-2.5 bg-white border border-slate-300 focus-within:border-[#E50914] rounded-xl px-3.5 py-2.5 shadow-sm">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search by screen, row, seat, or theatre..."
                className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 outline-none"
              />
            </div>

            {isSuperAdmin && theatres.length > 0 && (
              <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 shadow-sm">
                <Building2 className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
                <select
                  value={activeTheatreId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    onChangeTheatreFilter?.(nextId);
                    onRefreshQrHistory?.(nextId);
                  }}
                  className="bg-transparent text-xs font-extrabold text-slate-900 outline-none cursor-pointer"
                  aria-label="Filter QR History by Theatre"
                >
                  <option value="ALL">All Theatres</option>
                  {theatres.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <select
              value={historyTypeFilter}
              onChange={(e) => setHistoryTypeFilter(e.target.value)}
              className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none shadow-sm"
            >
              <option value="ALL">All Sticker Types</option>
              <option value="SEAT">Seat QR Stickers</option>
              <option value="COUNTER">Counter Standee QR</option>
            </select>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-14 text-center text-slate-500 text-xs shadow-sm">
              <History className="w-10 h-10 mx-auto text-slate-300 mb-3" />
              <p className="text-sm font-extrabold text-slate-900 font-heading">
                No generated QR stickers saved yet
              </p>
              <p className="mt-1">
                Generate a Seat QR batch or Counter Standee QR to save it in history.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="p-4">Theatre</th>
                      <th className="p-4">Type</th>
                      <th className="p-4">Location / Seat</th>
                      <th className="p-4">Generated On</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredHistory.map((item) => {
                      const isCounter = item.sticker_type === 'COUNTER';
                      return (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-4 font-bold text-slate-900">
                            {item.theatre_name || theatreInfo.name}
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${
                                isCounter
                                  ? 'bg-slate-900 text-[#F5C518] border-slate-900'
                                  : 'bg-red-50 text-[#E50914] border-red-200'
                              }`}
                            >
                              {isCounter ? 'COUNTER STANDEE' : 'SEAT QR'}
                            </span>
                          </td>
                          <td className="p-4 font-extrabold text-slate-800">
                            {isCounter
                              ? 'Lobby Express Counter'
                              : `${item.screen_name} • ${item.row_label} • ${item.seat_number}`}
                          </td>
                          <td className="p-4 text-slate-500">
                            {new Date(item.created_at).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </td>
                          <td className="p-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleDownloadDesignedPng({
                                    theatreName: item.theatre_name || theatreInfo.name,
                                    type: isCounter ? 'counter' : 'seat',
                                    screen: item.screen_name,
                                    row: item.row_label,
                                    seat: item.seat_number,
                                    targetUrl: item.target_url,
                                    designConfig: item.design_config || activeDesign
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="Download Designed Sticker PNG"
                              >
                                <Download className="w-3.5 h-3.5 text-[#E50914]" />
                                <span>Download Card</span>
                              </button>
                              <a
                                href={item.target_url}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                                title="Test Scan URL"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                              <button
                                type="button"
                                onClick={() => onDeleteQrHistory?.(item.id)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-[#E50914] cursor-pointer"
                                title="Delete Record"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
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

      {/* Confirmation Popup: Generate QR */}
      <ConfirmModal
        isOpen={Boolean(confirmGenerateMode)}
        title={
          confirmGenerateMode === 'batch'
            ? 'Confirm Generate Batch QR Stickers'
            : 'Confirm Generate & Save Counter QR'
        }
        description="Save this customized QR sticker configuration to your theatre's QR sticker history."
        icon={QrCode}
        confirmVariant="red"
        confirmLabel={confirmGenerateMode === 'batch' ? 'Generate & Save Sheet' : 'Generate & Save'}
        onCancel={() => setConfirmGenerateMode(null)}
        onConfirm={() => {
          const mode = confirmGenerateMode;
          setConfirmGenerateMode(null);
          if (mode === 'batch') {
            onGenerateBatch();
          } else {
            onSaveSingleQrToHistory?.();
          }
        }}
      >
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <p>
            <strong>Theatre:</strong> {theatreInfo.name}
          </p>
          {qrType === 'counter' ? (
            <p>
              <strong>Type:</strong> Express Counter Standee QR
            </p>
          ) : (
            <>
              <p>
                <strong>Screen:</strong> {selectedScreen}
              </p>
              <p>
                <strong>Rows &amp; Seats:</strong> {selectedRowBatch.join(', ')} ({seatsPerRow}{' '}
                seats/row = <strong>{selectedRowBatch.length * seatsPerRow} stickers</strong>)
              </p>
            </>
          )}
        </div>
      </ConfirmModal>

      {/* Confirmation Popup: Print QR */}
      <ConfirmModal
        isOpen={Boolean(confirmPrintMode)}
        title="Confirm Print QR Sticker(s)"
        description="Your browser print dialog will open formatted for clean sticker printing."
        icon={Printer}
        confirmVariant="amber"
        confirmLabel="Print Now"
        onCancel={() => setConfirmPrintMode(null)}
        onConfirm={() => {
          const mode = confirmPrintMode;
          setConfirmPrintMode(null);
          triggerActualPrint(mode);
        }}
      >
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
          {confirmPrintMode === 'batch'
            ? `Ready to print ${batchQrStickers.length} QR stickers for ${selectedScreen}.`
            : `Ready to print the customized ${
                qrType === 'counter'
                  ? 'Express Counter Standee'
                  : `${selectedScreen} • Row ${selectedRow} • Seat ${selectedSeatNum}`
              } sticker card.`}
        </div>
      </ConfirmModal>
    </div>
  );
}
