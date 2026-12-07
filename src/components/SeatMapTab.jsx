import React, { useState, useEffect, useMemo } from 'react';
import {
  Armchair, Building2, RefreshCw, MapPin, Phone, Clock,
  Check, CheckCircle2, XCircle, Bike, X, ShoppingBag,
  AlertTriangle, Sparkles
} from 'lucide-react';
import ConfirmModal from './ConfirmModal';

const DELAY_THRESHOLD_MS = 15 * 60 * 1000;

function normalizeRowLetter(val) {
  return String(val || '').replace(/^row\s+/i, '').trim().toUpperCase();
}

function normalizeSeatNumber(val) {
  return String(val || '').replace(/^seat\s+/i, '').trim();
}

function getOrderElapsedInfo(order, nowMs) {
  const createdMs = order?.created_at ? new Date(order.created_at).getTime() : nowMs;
  const elapsedMs = Math.max(0, nowMs - (Number.isFinite(createdMs) ? createdMs : nowMs));
  const elapsedMins = Math.floor(elapsedMs / 60000);
  const isClosed = order?.order_status === 'DELIVERED' || order?.order_status === 'CANCELLED';
  const isDelayed = !isClosed && elapsedMs >= DELAY_THRESHOLD_MS;
  return { elapsedMins, isDelayed, isClosed };
}

function getStatusVisual(order, nowMs) {
  if (!order) {
    return {
      key: 'AVAILABLE',
      shortLabel: '',
      fullLabel: 'Available Seat',
      seatTile:
        'bg-white border-slate-300 text-slate-700 hover:border-slate-500 hover:bg-slate-50',
      seatAccent: 'bg-slate-200',
      orderText: 'text-slate-400',
      statusChip: 'bg-slate-100 text-slate-600 border-slate-200',
      drawerBanner: 'bg-slate-100 text-slate-800 border-slate-200'
    };
  }

  const { elapsedMins, isDelayed } = getOrderElapsedInfo(order, nowMs);
  if (isDelayed) {
    return {
      key: 'DELAYED',
      shortLabel: `DELAY ${elapsedMins}m`,
      fullLabel: `Delayed • ${elapsedMins}m`,
      seatTile:
        'bg-[#D90B16] border-red-900 text-white shadow-md ring-2 ring-red-200 hover:brightness-110',
      seatAccent: 'bg-amber-300',
      orderText: 'text-red-100',
      statusChip: 'bg-white text-[#D90B16] border-white animate-pulse',
      drawerBanner: 'bg-[#D90B16] text-white border-red-900'
    };
  }

  switch (order.order_status) {
    case 'PLACED':
      return {
        key: 'NEW',
        shortLabel: 'NEW',
        fullLabel: 'New Order',
        seatTile:
          'bg-amber-400 border-amber-500 text-slate-950 shadow-sm ring-2 ring-amber-100 hover:bg-amber-300',
        seatAccent: 'bg-amber-700/30',
        orderText: 'text-slate-900',
        statusChip: 'bg-amber-950/10 text-slate-950 border-amber-700/20',
        drawerBanner: 'bg-amber-400 text-slate-950 border-amber-500'
      };
    case 'ACCEPTED':
    case 'PREPARING':
      return {
        key: 'PREPARING',
        shortLabel: 'PREP',
        fullLabel: 'Preparing',
        seatTile:
          'bg-blue-600 border-blue-700 text-white shadow-sm hover:bg-blue-500',
        seatAccent: 'bg-blue-300/60',
        orderText: 'text-blue-100',
        statusChip: 'bg-white/20 text-white border-white/25',
        drawerBanner: 'bg-blue-600 text-white border-blue-700'
      };
    case 'ON_THE_WAY':
      return {
        key: 'ON_THE_WAY',
        shortLabel: 'ON WAY',
        fullLabel: 'Out for Delivery',
        seatTile:
          'bg-violet-600 border-violet-700 text-white shadow-sm hover:bg-violet-500',
        seatAccent: 'bg-violet-200/70',
        orderText: 'text-violet-100',
        statusChip: 'bg-white/20 text-white border-white/25',
        drawerBanner: 'bg-violet-600 text-white border-violet-700'
      };
    case 'DELIVERED':
      return {
        key: 'DELIVERED',
        shortLabel: 'DONE',
        fullLabel: 'Delivered',
        seatTile:
          'bg-emerald-500 border-emerald-600 text-white shadow-xs hover:bg-emerald-400',
        seatAccent: 'bg-emerald-200/70',
        orderText: 'text-emerald-50',
        statusChip: 'bg-white/20 text-white border-white/25',
        drawerBanner: 'bg-emerald-600 text-white border-emerald-700'
      };
    case 'CANCELLED':
      return {
        key: 'CANCELLED',
        shortLabel: 'REJECTED',
        fullLabel: 'Rejected',
        seatTile:
          'bg-rose-100 border-rose-300 text-rose-900 hover:bg-rose-200/80',
        seatAccent: 'bg-rose-300',
        orderText: 'text-rose-700',
        statusChip: 'bg-white text-rose-700 border-rose-300',
        drawerBanner: 'bg-rose-100 text-rose-900 border-rose-300'
      };
    default:
      return {
        key: 'AVAILABLE',
        shortLabel: '',
        fullLabel: order.order_status,
        seatTile: 'bg-slate-200 border-slate-300 text-slate-800',
        seatAccent: 'bg-slate-400',
        orderText: 'text-slate-600',
        statusChip: 'bg-white text-slate-700 border-slate-300',
        drawerBanner: 'bg-slate-100 text-slate-900 border-slate-200'
      };
  }
}

export default function SeatMapTab({
  orders = [],
  screens = [],
  theatres = [],
  currentUser,
  isSuperAdmin = false,
  activeTheatreId = 'ALL',
  onChangeTheatreFilter,
  isRefreshingOrders = false,
  onRefresh,
  onUpdateStatus
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedMapTheatreId, setSelectedMapTheatreId] = useState(() =>
    isSuperAdmin
      ? activeTheatreId !== 'ALL'
        ? activeTheatreId
        : theatres[0]?.id
        ? String(theatres[0].id)
        : ''
      : String(currentUser?.theatre_id || '')
  );
  const [selectedScreenId, setSelectedScreenId] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedSeatDetail, setSelectedSeatDetail] = useState(null); // { kind: 'seat' | 'counter', key, rowLetter, seatNum, orders }
  const [selectedOrderIdInDrawer, setSelectedOrderIdInDrawer] = useState(null);

  // Action popups (Reject Reason / 4-Digit Delivery PIN)
  const [pendingAction, setPendingAction] = useState(null);
  const [rejectReason, setRejectReason] = useState('Unavailable at theatre kitchen');
  const [deliveryPinInput, setDeliveryPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isSuperAdmin && currentUser?.theatre_id) {
      setSelectedMapTheatreId(String(currentUser.theatre_id));
    } else if (isSuperAdmin) {
      if (activeTheatreId !== 'ALL') {
        setSelectedMapTheatreId(String(activeTheatreId));
      } else if (!selectedMapTheatreId && theatres[0]?.id) {
        setSelectedMapTheatreId(String(theatres[0].id));
      }
    }
  }, [isSuperAdmin, currentUser?.theatre_id, activeTheatreId, theatres]);

  const theatreScreens = useMemo(() => {
    return screens.filter(
      (sc) => !selectedMapTheatreId || String(sc.theatre_id) === String(selectedMapTheatreId)
    );
  }, [screens, selectedMapTheatreId]);

  useEffect(() => {
    if (theatreScreens.length === 0) {
      setSelectedScreenId('');
      return;
    }
    const stillExists = theatreScreens.some((sc) => String(sc.id) === String(selectedScreenId));
    if (!stillExists) {
      setSelectedScreenId(String(theatreScreens[0].id));
    }
  }, [theatreScreens, selectedScreenId]);

  const activeScreenObj =
    theatreScreens.find((sc) => String(sc.id) === String(selectedScreenId)) ||
    theatreScreens[0] ||
    null;

  const activeTheatreObj =
    theatres.find((t) => String(t.id) === String(selectedMapTheatreId)) || null;

  const theatreOrders = useMemo(() => {
    return orders.filter(
      (o) => !selectedMapTheatreId || String(o.theatre_id) === String(selectedMapTheatreId)
    );
  }, [orders, selectedMapTheatreId]);

  const screenSeatOrders = useMemo(() => {
    if (!activeScreenObj) return [];
    const targetName = activeScreenObj.name?.trim().toLowerCase();
    return theatreOrders.filter(
      (o) => o.order_type !== 'COUNTER' && o.screen_name?.trim().toLowerCase() === targetName
    );
  }, [theatreOrders, activeScreenObj]);

  const counterOrders = useMemo(() => {
    return theatreOrders.filter((o) => o.order_type === 'COUNTER');
  }, [theatreOrders]);

  // Group seat orders by "ROW:SEAT" (active open orders first, then newest)
  const ordersBySeatKey = useMemo(() => {
    const map = {};
    for (const o of screenSeatOrders) {
      const r = normalizeRowLetter(o.row_label);
      const s = normalizeSeatNumber(o.seat_number);
      if (!r || !s) continue;
      const key = `${r}:${s}`;
      if (!map[key]) map[key] = [];
      map[key].push(o);
    }
    Object.values(map).forEach((list) => {
      list.sort((a, b) => {
        const aClosed = a.order_status === 'DELIVERED' || a.order_status === 'CANCELLED';
        const bClosed = b.order_status === 'DELIVERED' || b.order_status === 'CANCELLED';
        if (aClosed !== bClosed) return aClosed ? 1 : -1;
        return new Date(b.created_at) - new Date(a.created_at);
      });
    });
    return map;
  }, [screenSeatOrders]);

  const rowCount = activeScreenObj
    ? Math.min(26, Math.max(1, parseInt(activeScreenObj.total_rows || 8, 10)))
    : 0;
  const totalSeats = activeScreenObj ? parseInt(activeScreenObj.total_seats || 120, 10) : 0;
  const seatsPerRow =
    rowCount > 0 ? Math.min(100, Math.max(1, Math.round(totalSeats / rowCount))) : 0;
  const rows = Array.from({ length: rowCount }, (_, i) => String.fromCharCode(65 + i));
  const seatNums = Array.from({ length: seatsPerRow }, (_, i) => String(i + 1));
  const aisleAfterIndex = seatsPerRow >= 6 ? Math.floor(seatsPerRow / 2) - 1 : -1;

  // Live counts per status category on current screen
  const seatCounts = useMemo(() => {
    const counts = {
      ALL: rowCount * seatsPerRow,
      AVAILABLE: 0,
      NEW: 0,
      PREPARING: 0,
      ON_THE_WAY: 0,
      DELAYED: 0,
      DELIVERED: 0,
      CANCELLED: 0
    };
    for (const r of rows) {
      for (const s of seatNums) {
        const seatOrders = ordersBySeatKey[`${r}:${s}`] || [];
        const primary = seatOrders[0] || null;
        const vis = getStatusVisual(primary, nowMs);
        counts[vis.key] = (counts[vis.key] || 0) + 1;
      }
    }
    return counts;
  }, [rows, seatNums, ordersBySeatKey, nowMs, rowCount, seatsPerRow]);

  // Keep side drawer live when orders poll or status changes
  const activeDrawerOrders = useMemo(() => {
    if (!selectedSeatDetail) return [];
    if (selectedSeatDetail.kind === 'counter') {
      return counterOrders;
    }
    return ordersBySeatKey[selectedSeatDetail.key] || [];
  }, [selectedSeatDetail, ordersBySeatKey, counterOrders]);

  const activeDrawerOrder =
    activeDrawerOrders.find((o) => o.id === selectedOrderIdInDrawer) ||
    activeDrawerOrders[0] ||
    null;

  const openSeatDrawer = (rowLetter, seatNum) => {
    const key = `${rowLetter}:${seatNum}`;
    const list = ordersBySeatKey[key] || [];
    setSelectedSeatDetail({ kind: 'seat', key, rowLetter, seatNum });
    setSelectedOrderIdInDrawer(list[0]?.id || null);
  };

  const openCounterDrawer = (order) => {
    setSelectedSeatDetail({ kind: 'counter', key: 'COUNTER', rowLetter: 'Counter', seatNum: 'Lobby' });
    setSelectedOrderIdInDrawer(order.id);
  };

  const closeDrawer = () => {
    setSelectedSeatDetail(null);
    setSelectedOrderIdInDrawer(null);
  };

  const getActiveOrderCountForScreen = (scName) => {
    const lower = scName?.trim().toLowerCase();
    return theatreOrders.filter(
      (o) =>
        o.order_type !== 'COUNTER' &&
        o.screen_name?.trim().toLowerCase() === lower &&
        ['PLACED', 'ACCEPTED', 'PREPARING', 'ON_THE_WAY'].includes(o.order_status)
    ).length;
  };

  const legendItems = [
    { id: 'ALL', label: 'All Seats', count: seatCounts.ALL, swatch: 'bg-slate-800 border-slate-900' },
    { id: 'NEW', label: 'New Order', count: seatCounts.NEW, swatch: 'bg-amber-400 border-amber-500' },
    { id: 'PREPARING', label: 'Preparing', count: seatCounts.PREPARING, swatch: 'bg-blue-600 border-blue-700' },
    { id: 'ON_THE_WAY', label: 'Out for Delivery', count: seatCounts.ON_THE_WAY, swatch: 'bg-violet-600 border-violet-700' },
    { id: 'DELAYED', label: 'Delayed >15m', count: seatCounts.DELAYED, swatch: 'bg-[#D90B16] border-red-900' },
    { id: 'DELIVERED', label: 'Delivered', count: seatCounts.DELIVERED, swatch: 'bg-emerald-500 border-emerald-600' },
    { id: 'CANCELLED', label: 'Rejected', count: seatCounts.CANCELLED, swatch: 'bg-rose-200 border-rose-400' },
    { id: 'AVAILABLE', label: 'No Order', count: seatCounts.AVAILABLE, swatch: 'bg-white border-slate-300' }
  ];

  return (
    <div className="space-y-5">
      {/* Header & Theatre / Screen Selector */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-[#E50914] shrink-0">
              <Armchair className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading flex items-center gap-2 flex-wrap">
                <span>Live Auditorium Seat Map</span>
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider">
                  Live Sync
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Interactive BookMyShow-style seat grid — click any seat to inspect or manage orders in the side panel
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isSuperAdmin && theatres.length > 0 && (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2">
                <Building2 className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
                <select
                  value={selectedMapTheatreId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedMapTheatreId(nextId);
                    onChangeTheatreFilter?.(nextId);
                    closeDrawer();
                  }}
                  className="bg-transparent text-xs font-extrabold text-slate-900 outline-none cursor-pointer"
                >
                  {theatres.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => onRefresh?.()}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshingOrders ? 'animate-spin text-[#E50914]' : ''}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Auditorium Screen Tabs */}
        {theatreScreens.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-slate-100">
            {theatreScreens.map((sc) => {
              const isSelected = String(sc.id) === String(activeScreenObj?.id);
              const activeCnt = getActiveOrderCountForScreen(sc.name);
              const scRows = Math.min(26, Math.max(1, parseInt(sc.total_rows || 8, 10)));
              const scPerRow = Math.min(100, Math.max(1, Math.round(parseInt(sc.total_seats || 120, 10) / scRows)));
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setSelectedScreenId(String(sc.id));
                    closeDrawer();
                  }}
                  className={`px-4 py-2.5 rounded-xl border text-left transition-all cursor-pointer shrink-0 flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-[#E50914] border-[#E50914] text-white shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div>
                    <div className="text-xs font-black flex items-center gap-1.5">
                      <span>{sc.name}</span>
                      {activeCnt > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                            isSelected ? 'bg-white text-[#E50914]' : 'bg-[#E50914] text-white'
                          }`}
                        >
                          {activeCnt}
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[10px] block ${
                        isSelected ? 'text-red-100' : 'text-slate-500'
                      }`}
                    >
                      {sc.screen_type} • Rows A–{String.fromCharCode(64 + scRows)} ({scPerRow}/row)
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive Status Color Selection & Legend */}
      {activeScreenObj && (
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 shadow-sm flex items-center gap-2 overflow-x-auto no-scrollbar">
          {legendItems.map((item) => {
            const active = statusFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(active && item.id !== 'ALL' ? 'ALL' : item.id)}
                className={`px-3 py-2 rounded-xl border text-xs font-extrabold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded border shrink-0 ${item.swatch}`} />
                <span>{item.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* BookMyShow Auditorium Seating Canvas */}
      {!activeScreenObj ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-14 text-center shadow-sm">
          <Armchair className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <p className="text-base font-black text-slate-900 font-heading">
            No screens configured for this theatre yet
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Add screens and row/seat layouts in Screens &amp; Halls to render the auditorium seat map.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-sm space-y-6">
          {/* Curved Cinema Screen Visual */}
          <div className="flex flex-col items-center pt-1 pb-2">
            <div className="w-full max-w-2xl relative flex flex-col items-center">
              <div className="w-full h-3.5 rounded-t-[100%] border-t-4 border-[#E50914] bg-gradient-to-b from-red-500/20 to-transparent" />
              <div className="mt-1 px-4 py-1 rounded-full bg-slate-900 text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-xs">
                Screen This Way • {activeScreenObj.name} ({activeTheatreObj?.name || 'Cinema'})
              </div>
              <span className="text-[11px] text-slate-400 font-semibold mt-1">
                {rowCount} Rows (A–{String.fromCharCode(64 + rowCount)}) × {seatsPerRow} Seats/Row • Click any seat to view details
              </span>
            </div>
          </div>

          {/* Scrollable Seat Rows */}
          <div className="overflow-x-auto pb-3">
            <div className="inline-flex flex-col gap-2 min-w-full px-1">
              {rows.map((rowLetter) => (
                <div key={rowLetter} className="flex items-center gap-2">
                  {/* Left Sticky Row Badge */}
                  <div className="sticky left-0 z-10 w-8 h-12 rounded-xl bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0 shadow-xs">
                    {rowLetter}
                  </div>

                  {/* Seats across row */}
                  <div className="flex items-center gap-1.5">
                    {seatNums.map((seatNum, idx) => {
                      const seatKey = `${rowLetter}:${seatNum}`;
                      const seatOrders = ordersBySeatKey[seatKey] || [];
                      const primaryOrder = seatOrders[0] || null;
                      const visual = getStatusVisual(primaryOrder, nowMs);
                      const isSelected =
                        selectedSeatDetail?.kind === 'seat' && selectedSeatDetail?.key === seatKey;
                      const matchesFilter =
                        statusFilter === 'ALL' || visual.key === statusFilter;

                      return (
                        <button
                          key={seatKey}
                          type="button"
                          onClick={() => openSeatDrawer(rowLetter, seatNum)}
                          className={`relative w-[68px] h-[52px] rounded-t-xl rounded-b-lg border flex flex-col items-center justify-between px-1.5 py-1 transition-all cursor-pointer shrink-0 ${
                            visual.seatTile
                          } ${idx === aisleAfterIndex ? 'mr-5' : ''} ${
                            isSelected ? 'ring-3 ring-slate-900 scale-105 z-10' : ''
                          } ${!matchesFilter ? 'opacity-25 scale-95' : ''}`}
                          title={
                            primaryOrder
                              ? `${rowLetter}${seatNum} • #${primaryOrder.order_code} (${visual.fullLabel})`
                              : `Row ${rowLetter} • Seat ${seatNum} (Available)`
                          }
                        >
                          {/* Top row: Seat code + multiple orders dot */}
                          <div className="w-full flex items-center justify-between leading-none">
                            <span className="text-[10px] font-black tracking-tight">
                              {rowLetter}{seatNum}
                            </span>
                            {seatOrders.length > 1 && (
                              <span className="px-1 rounded-full bg-slate-950/80 text-white text-[8px] font-black leading-tight">
                                {seatOrders.length}
                              </span>
                            )}
                          </div>

                          {/* Middle: Order code & Status when ordered */}
                          {primaryOrder ? (
                            <div className="w-full text-center leading-tight">
                              <span className="block text-[9px] font-mono font-black truncate">
                                #{primaryOrder.order_code}
                              </span>
                              <span className={`block text-[8px] font-extrabold uppercase truncate ${visual.orderText}`}>
                                {visual.shortLabel}
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center flex-1">
                              <span className="text-[9px] font-bold text-slate-300">—</span>
                            </div>
                          )}

                          {/* Bottom seat cushion accent bar */}
                          <div className={`w-8 h-1 rounded-full ${visual.seatAccent}`} />
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Row Badge */}
                  <div className="w-8 h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 text-xs font-black flex items-center justify-center shrink-0">
                    {rowLetter}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Express Lobby Counter Orders (when any exist for this theatre) */}
          {counterOrders.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#E50914]" />
                  <span>Lobby Express Counter Orders ({counterOrders.length})</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {counterOrders.slice(0, 12).map((co) => {
                  const visual = getStatusVisual(co, nowMs);
                  return (
                    <button
                      key={co.id}
                      type="button"
                      onClick={() => openCounterDrawer(co)}
                      className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-2 cursor-pointer transition-all ${visual.seatTile}`}
                    >
                      <span className="font-mono font-black">#{co.order_code}</span>
                      <span className="text-[10px] uppercase">{visual.shortLabel}</span>
                      <span className="text-[11px] font-black">₹{co.total_amount}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Animated Right Side Order Details Drawer */}
      {selectedSeatDetail && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex justify-end animate-fade-in"
          onClick={closeDrawer}
        >
          <aside
            className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-slide-in-right"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-3 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-[#E50914] font-black text-sm shrink-0">
                  {selectedSeatDetail.kind === 'counter'
                    ? 'CTR'
                    : `${selectedSeatDetail.rowLetter}${selectedSeatDetail.seatNum}`}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-slate-900 font-heading truncate">
                    {selectedSeatDetail.kind === 'counter'
                      ? 'Lobby Express Counter'
                      : `${activeScreenObj?.name || 'Screen'} • Row ${selectedSeatDetail.rowLetter} • Seat ${selectedSeatDetail.seatNum}`}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">
                    {activeTheatreObj?.name || currentUser?.theatre_name || 'Seatbae Theatre'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeDrawer}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
                aria-label="Close seat drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Multiple Orders Switcher on the Same Seat */}
            {activeDrawerOrders.length > 1 && (
              <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {activeDrawerOrders.map((ord) => {
                  const vis = getStatusVisual(ord, nowMs);
                  const active = ord.id === activeDrawerOrder?.id;
                  return (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => setSelectedOrderIdInDrawer(ord.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap border cursor-pointer flex items-center gap-1.5 shrink-0 ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span>#{ord.order_code}</span>
                      <span className="opacity-75">• {vis.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {!activeDrawerOrder ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
                    <Armchair className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-slate-900 font-heading">
                      Seat {selectedSeatDetail.rowLetter}{selectedSeatDetail.seatNum} is Available
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                      No snack orders have been placed from this seat on {activeScreenObj?.name}.
                    </p>
                  </div>
                </div>
              ) : (
                (() => {
                  const visual = getStatusVisual(activeDrawerOrder, nowMs);
                  const { elapsedMins, isDelayed } = getOrderElapsedInfo(activeDrawerOrder, nowMs);
                  const isNew = activeDrawerOrder.order_status === 'PLACED';
                  const isPreparing = ['ACCEPTED', 'PREPARING'].includes(activeDrawerOrder.order_status);
                  const isOnTheWay = activeDrawerOrder.order_status === 'ON_THE_WAY';
                  const isCompleted = activeDrawerOrder.order_status === 'DELIVERED';
                  const isRejected = activeDrawerOrder.order_status === 'CANCELLED';

                  return (
                    <>
                      {/* Status Banner */}
                      <div className={`p-4 rounded-2xl border space-y-1.5 ${visual.drawerBanner}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-mono font-black">
                            Order #{activeDrawerOrder.order_code}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${visual.statusChip}`}>
                            {visual.fullLabel}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] opacity-90">
                          <span className="flex items-center gap-1 font-semibold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              Placed{' '}
                              {new Date(activeDrawerOrder.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}{' '}
                              ({elapsedMins}m ago)
                            </span>
                          </span>
                          {isDelayed && (
                            <span className="font-black flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              OVER 15m
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Customer & Payment Details */}
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-bold flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-[#E50914]" />
                            <span>Customer Mobile</span>
                          </span>
                          <span className="font-black text-slate-900">
                            {activeDrawerOrder.customer_phone}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-bold flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#E50914]" />
                            <span>Location</span>
                          </span>
                          <span className="font-extrabold text-slate-900">
                            {activeDrawerOrder.order_type === 'COUNTER'
                              ? 'Lobby Counter Pickup'
                              : `${activeDrawerOrder.screen_name} • ${activeDrawerOrder.row_label} • ${activeDrawerOrder.seat_number}`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-bold">Payment</span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-[10px]">
                            {activeDrawerOrder.payment_status || 'PAID'} ({activeDrawerOrder.payment_method || 'UPI'})
                          </span>
                        </div>
                      </div>

                      {/* Ordered Items & Bill Summary */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs shadow-xs">
                        <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
                          <ShoppingBag className="w-3.5 h-3.5 text-[#E50914]" />
                          <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                            Ordered Snacks ({activeDrawerOrder.items?.length || 0})
                          </span>
                        </div>

                        <div className="space-y-2">
                          {activeDrawerOrder.items?.map((it, idx) => (
                            <div key={idx} className="flex justify-between gap-2 font-semibold">
                              <span className="text-slate-800">
                                <strong className="text-[#E50914] mr-1.5">{it.quantity}×</strong>
                                {it.item_name}
                              </span>
                              <span className="text-slate-700 shrink-0">₹{it.total_price}</span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
                          <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span className="font-bold text-slate-800">₹{activeDrawerOrder.subtotal}</span>
                          </div>
                          {parseFloat(activeDrawerOrder.tax_gst || 0) > 0 && (
                            <div className="flex justify-between">
                              <span>GST Tax</span>
                              <span className="font-bold text-slate-800">₹{activeDrawerOrder.tax_gst}</span>
                            </div>
                          )}
                          {parseFloat(activeDrawerOrder.platform_fee_amount || 0) > 0 && (
                            <div className="flex justify-between">
                              <span>{activeDrawerOrder.platform_fee_name || 'Platform Fee'}</span>
                              <span className="font-bold text-slate-800">
                                ₹{activeDrawerOrder.platform_fee_amount}
                              </span>
                            </div>
                          )}
                          {parseFloat(activeDrawerOrder.delivery_fee || 0) > 0 && (
                            <div className="flex justify-between">
                              <span>Seat Delivery</span>
                              <span className="font-bold text-slate-800">
                                ₹{activeDrawerOrder.delivery_fee}
                              </span>
                            </div>
                          )}
                          <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm font-black text-slate-900">
                            <span>Total Bill</span>
                            <span className="text-[#E50914]">₹{activeDrawerOrder.total_amount}</span>
                          </div>
                        </div>
                      </div>

                      {/* Direct Order Workflow Controls */}
                      <div className="pt-2 space-y-2">
                        {isNew && (
                          <div className="grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setRejectReason('Unavailable at theatre kitchen');
                                setPendingAction({ type: 'reject', order: activeDrawerOrder });
                              }}
                              className="py-3 bg-slate-100 hover:bg-red-50 border border-slate-200 hover:border-red-300 text-slate-700 hover:text-red-700 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4 text-[#E50914]" />
                              <span>Reject</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ type: 'accept', order: activeDrawerOrder })
                              }
                              className="py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                            >
                              <Check className="w-4 h-4 stroke-[3]" />
                              <span>Accept Order</span>
                            </button>
                          </div>
                        )}

                        {isPreparing && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus?.(activeDrawerOrder.id, 'ON_THE_WAY')}
                            className="w-full py-3 bg-[#E50914] hover:bg-red-700 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <Bike className="w-4 h-4" />
                            <span>Send to Seat (Out for Delivery)</span>
                          </button>
                        )}

                        {isOnTheWay && (
                          <button
                            type="button"
                            onClick={() => {
                              const pin = String(Math.floor(1000 + Math.random() * 9000));
                              setDeliveryPinInput('');
                              setPinError('');
                              setPendingAction({ type: 'deliver', order: activeDrawerOrder, pin });
                            }}
                            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Mark Delivered to Seat</span>
                          </button>
                        )}

                        {isCompleted && (
                          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-xs font-extrabold text-emerald-700">
                            ✓ Order Delivered &amp; Closed
                          </div>
                        )}

                        {isRejected && (
                          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-center text-xs font-extrabold text-rose-700">
                            Order Rejected {activeDrawerOrder.notes ? `— ${activeDrawerOrder.notes}` : ''}
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Accept / Reject / 4-Digit Delivery PIN Modal */}
      <ConfirmModal
        isOpen={Boolean(pendingAction)}
        title={
          pendingAction?.type === 'accept'
            ? `Accept Order #${pendingAction?.order?.order_code}?`
            : pendingAction?.type === 'deliver'
            ? `Verify Delivery — #${pendingAction?.order?.order_code}`
            : `Reject Order #${pendingAction?.order?.order_code}?`
        }
        description={
          pendingAction?.type === 'accept'
            ? 'Kitchen will confirm the order and start preparing snacks immediately.'
            : pendingAction?.type === 'deliver'
            ? 'Enter the 4-digit PIN displayed below to close this order as delivered.'
            : 'Customer will be notified immediately that the order was rejected.'
        }
        icon={pendingAction?.type === 'reject' ? XCircle : CheckCircle2}
        confirmVariant={
          pendingAction?.type === 'accept'
            ? 'amber'
            : pendingAction?.type === 'deliver'
            ? 'emerald'
            : 'red'
        }
        confirmLabel={
          pendingAction?.type === 'accept'
            ? 'Yes, Accept Order'
            : pendingAction?.type === 'deliver'
            ? 'Verify PIN & Close Order'
            : 'Yes, Reject Order'
        }
        confirmDisabled={
          pendingAction?.type === 'deliver' && deliveryPinInput !== pendingAction?.pin
        }
        onCancel={() => {
          setPendingAction(null);
          setDeliveryPinInput('');
          setPinError('');
        }}
        onConfirm={() => {
          if (!pendingAction) return;
          if (pendingAction.type === 'accept') {
            onUpdateStatus?.(pendingAction.order.id, 'ACCEPTED');
          } else if (pendingAction.type === 'deliver') {
            if (deliveryPinInput !== pendingAction.pin) {
              setPinError('Entered PIN does not match. Please enter the exact 4-digit PIN.');
              return;
            }
            onUpdateStatus?.(pendingAction.order.id, 'DELIVERED');
          } else {
            onUpdateStatus?.(
              pendingAction.order.id,
              'CANCELLED',
              null,
              rejectReason.trim() || 'Unavailable at theatre kitchen'
            );
          }
          setPendingAction(null);
          setDeliveryPinInput('');
          setPinError('');
        }}
      >
        {pendingAction && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p>
                <strong>Location:</strong>{' '}
                {pendingAction.order.order_type === 'COUNTER'
                  ? 'Lobby Snack Counter'
                  : `${pendingAction.order.screen_name} • ${pendingAction.order.row_label} • ${pendingAction.order.seat_number}`}
              </p>
              <p>
                <strong>Total Bill:</strong> ₹{pendingAction.order.total_amount}
              </p>
            </div>

            {pendingAction.type === 'deliver' && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700 block">
                    Random 4-Digit Delivery PIN
                  </span>
                  <div className="text-3xl font-mono font-black tracking-[0.45em] text-emerald-800 pl-3 select-all">
                    {pendingAction.pin}
                  </div>
                </div>

                <div>
                  <label className="text-slate-700 font-bold block mb-1.5">
                    Enter 4-Digit PIN Shown Above
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    autoFocus
                    value={deliveryPinInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setDeliveryPinInput(digits);
                      setPinError('');
                    }}
                    placeholder="Enter 4-digit PIN"
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl p-3 text-center text-xl font-mono font-black tracking-[0.4em] text-slate-900 outline-none"
                  />
                  {pinError && (
                    <p className="text-[11px] font-bold text-[#E50914] mt-1.5">{pinError}</p>
                  )}
                  {deliveryPinInput.length === 4 && deliveryPinInput !== pendingAction.pin && !pinError && (
                    <p className="text-[11px] font-bold text-[#E50914] mt-1.5">
                      PIN does not match — please check the 4 digits above.
                    </p>
                  )}
                  {deliveryPinInput === pendingAction.pin && (
                    <p className="text-[11px] font-bold text-emerald-700 mt-1.5">
                      ✓ PIN matched — click Verify PIN &amp; Close Order to complete delivery.
                    </p>
                  )}
                </div>
              </div>
            )}

            {pendingAction.type === 'reject' && (
              <div>
                <label className="text-slate-700 font-bold block mb-1">
                  Reason shown to customer
                </label>
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Unavailable at theatre kitchen"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 outline-none"
                />
              </div>
            )}
          </div>
        )}
      </ConfirmModal>
    </div>
  );
}
