import React, { useState, useEffect } from 'react';
import {
  RefreshCw, MapPin, Bike, CheckCircle2,
  Check, Clock, IndianRupee, ShoppingBag, XCircle,
  AlertTriangle, Zap
} from 'lucide-react';
import ConfirmModal from './ConfirmModal';

const DELAY_THRESHOLD_MINUTES = 15;
const DELAY_THRESHOLD_MS = DELAY_THRESHOLD_MINUTES * 60 * 1000;

function formatINR(val) {
  return `₹${Math.round(parseFloat(val || 0)).toLocaleString('en-IN')}`;
}

function getOrderDelayInfo(order, nowMs) {
  const createdMs = order?.created_at ? new Date(order.created_at).getTime() : nowMs;
  const elapsedMs = Math.max(0, nowMs - (Number.isFinite(createdMs) ? createdMs : nowMs));
  const elapsedMins = Math.floor(elapsedMs / 60000);
  const isClosed = order?.order_status === 'DELIVERED' || order?.order_status === 'CANCELLED';
  const isDelayed = !isClosed && elapsedMs >= DELAY_THRESHOLD_MS;
  return { elapsedMins, isDelayed, isClosed };
}

export default function KdsTab({
  orders,
  screens,
  analytics,
  theatres = [],
  isSuperAdmin = false,
  activeTheatreId = 'ALL',
  onChangeTheatreFilter,
  selectedStatusFilter,
  setSelectedStatusFilter,
  selectedScreenFilter,
  setSelectedScreenFilter,
  isRefreshingOrders,
  onRefresh,
  onUpdateStatus,
  rechargeStatuses = [],
  canAccessRecharge = false,
  onGoToRecharge
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pendingAction, setPendingAction] = useState(null); // { type: 'accept' | 'reject' | 'deliver', order, pin? }
  const [rejectReason, setRejectReason] = useState('Unavailable at theatre kitchen');
  const [deliveryPinInput, setDeliveryPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const newOrdersCount = orders.filter((o) => o.order_status === 'PLACED').length;
  const preparingCount = orders.filter((o) =>
    ['ACCEPTED', 'PREPARING'].includes(o.order_status)
  ).length;
  const onTheWayCount = orders.filter((o) => o.order_status === 'ON_THE_WAY').length;
  const delayedOrdersCount = orders.filter((o) => getOrderDelayInfo(o, nowMs).isDelayed).length;
  const deliveredCount = orders.filter((o) => o.order_status === 'DELIVERED').length;
  const rejectedCount = orders.filter((o) => o.order_status === 'CANCELLED').length;

  const filteredOrders = orders.filter((o) => {
    const matchesStatus =
      selectedStatusFilter === 'ALL'
        ? true
        : selectedStatusFilter === 'NEW'
        ? o.order_status === 'PLACED'
        : selectedStatusFilter === 'PREPARING'
        ? ['ACCEPTED', 'PREPARING'].includes(o.order_status)
        : selectedStatusFilter === 'DELAYED'
        ? getOrderDelayInfo(o, nowMs).isDelayed
        : o.order_status === selectedStatusFilter;

    const matchesScreen =
      selectedScreenFilter === 'ALL'
        ? true
        : selectedScreenFilter === 'COUNTER'
        ? o.order_type === 'COUNTER'
        : o.screen_name === selectedScreenFilter;

    return matchesStatus && matchesScreen;
  });

  const screenOptions = [
    ...new Set([
      ...screens.map((s) => s.name),
      ...orders.filter((o) => o.order_type !== 'COUNTER' && o.screen_name).map((o) => o.screen_name)
    ])
  ];

  const expiredStatuses = rechargeStatuses.filter((s) => s.status === 'EXPIRED');
  const expiringStatuses = rechargeStatuses.filter((s) => s.status === 'EXPIRING_SOON');
  const noPlanStatuses = rechargeStatuses.filter((s) => s.status === 'NO_PLAN');
  const singleFocusedStatus =
    rechargeStatuses.length === 1 ? rechargeStatuses[0] : null;

  return (
    <div className="space-y-6">
      {/* Top Recharge Plan Expiry & Warning Alert Banners */}
      {expiredStatuses.length > 0 && (
        <div className="bg-red-50 border border-red-300 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E50914] text-white flex items-center justify-center shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black text-red-900">
                {singleFocusedStatus
                  ? `Recharge Plan Expired — ${singleFocusedStatus.theatre_name}`
                  : `${expiredStatuses.length} Theatre Plan(s) Expired — Recharge Required`}
              </h3>
              <p className="text-xs text-red-800 mt-0.5">
                {singleFocusedStatus
                  ? `Order volume reached ${formatINR(singleFocusedStatus.used_amount)} / ${formatINR(
                      singleFocusedStatus.effective_limit_amount
                    )} (${singleFocusedStatus.usage_percent}% used). ${
                      singleFocusedStatus.can_accept_orders
                        ? 'Orders are continuing in grace mode — recharge immediately.'
                        : 'Customer QR ordering is currently paused until you recharge.'
                    }`
                  : `Expired theatres: ${expiredStatuses
                      .map((s) => `${s.theatre_name} (${formatINR(s.used_amount)}/${formatINR(s.effective_limit_amount)})`)
                      .join(', ')}`}
              </p>
            </div>
          </div>

          {canAccessRecharge && onGoToRecharge && (
            <button
              type="button"
              onClick={onGoToRecharge}
              className="px-4 py-2 rounded-xl bg-[#E50914] hover:bg-red-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Recharge Now</span>
            </button>
          )}
        </div>
      )}

      {expiringStatuses.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs sm:text-sm font-black text-amber-950">
                {singleFocusedStatus
                  ? `Your Plan Is Getting Expired — ${singleFocusedStatus.usage_percent}% Quota Used`
                  : `${expiringStatuses.length} Theatre Plan(s) Getting Expired Soon`}
              </h3>
              <p className="text-xs text-amber-900 mt-0.5">
                {singleFocusedStatus
                  ? `${singleFocusedStatus.theatre_name} used ${formatINR(
                      singleFocusedStatus.used_amount
                    )} of ${formatINR(singleFocusedStatus.effective_limit_amount)} (${formatINR(
                      singleFocusedStatus.remaining_amount
                    )} remaining before expiry).`
                  : `Getting expired: ${expiringStatuses
                      .map((s) => `${s.theatre_name} (${s.usage_percent}% used • ${formatINR(s.remaining_amount)} left)`)
                      .join(', ')}`}
              </p>
              {singleFocusedStatus && (
                <div className="mt-2 max-w-md h-2 bg-amber-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 rounded-full transition-all"
                    style={{ width: `${Math.min(100, singleFocusedStatus.usage_percent)}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {canAccessRecharge && onGoToRecharge && (
            <button
              type="button"
              onClick={onGoToRecharge}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Recharge Early</span>
            </button>
          )}
        </div>
      )}

      {noPlanStatuses.length > 0 && expiredStatuses.length === 0 && expiringStatuses.length === 0 && (
        <div className="bg-slate-100 border border-slate-300 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-slate-700 font-bold">
            <Zap className="w-4 h-4 text-[#E50914] shrink-0" />
            <span>
              {singleFocusedStatus
                ? `${singleFocusedStatus.theatre_name} does not have an active recharge plan yet.`
                : `${noPlanStatuses.length} theatre(s) have no active recharge plan assigned yet.`}
            </span>
          </div>
          {canAccessRecharge && onGoToRecharge && (
            <button
              type="button"
              onClick={onGoToRecharge}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black cursor-pointer"
            >
              Activate Plan
            </button>
          )}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Awaiting Accept
            </span>
            <span className="text-2xl font-black text-amber-600 font-heading mt-0.5 block">
              {newOrdersCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Preparing / Out
            </span>
            <span className="text-2xl font-black text-[#E50914] font-heading mt-0.5 block">
              {preparingCount + onTheWayCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-[#E50914] shrink-0">
            <Bike className="w-5 h-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setSelectedStatusFilter(selectedStatusFilter === 'DELAYED' ? 'ALL' : 'DELAYED')
          }
          className={`text-left rounded-2xl p-4 flex items-center justify-between shadow-sm border transition-all cursor-pointer ${
            delayedOrdersCount > 0
              ? 'bg-[#D90B16] border-red-800 text-white ring-2 ring-red-200'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
          title="Filter orders delayed past 15 minutes"
        >
          <div>
            <span
              className={`text-[11px] font-bold uppercase tracking-wider block ${
                delayedOrdersCount > 0 ? 'text-red-100' : 'text-slate-500'
              }`}
            >
              Delayed (&gt;15m)
            </span>
            <span
              className={`text-2xl font-black font-heading mt-0.5 block ${
                delayedOrdersCount > 0 ? 'text-white' : 'text-[#E50914]'
              }`}
            >
              {delayedOrdersCount}
            </span>
          </div>
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
              delayedOrdersCount > 0
                ? 'bg-white text-[#D90B16] border-white'
                : 'bg-red-50 text-[#E50914] border-red-200'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Delivered
            </span>
            <span className="text-2xl font-black text-emerald-600 font-heading mt-0.5 block">
              {deliveredCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Today Revenue
            </span>
            <span className="text-2xl font-black text-slate-900 font-heading mt-0.5 block">
              ₹{analytics?.metrics?.total_revenue || 0}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* KDS Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading">
            Live Kitchen & Seat Orders Queue
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Orders pending over {DELAY_THRESHOLD_MINUTES} mins turn red until delivered or closed
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isSuperAdmin && theatres.length > 0 && (
            <select
              value={activeTheatreId}
              onChange={(e) => onChangeTheatreFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 focus:border-[#E50914] text-xs font-bold text-slate-900 px-3.5 py-2.5 rounded-xl outline-none"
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
            value={selectedScreenFilter}
            onChange={(e) => setSelectedScreenFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 focus:border-[#E50914] text-xs font-bold text-slate-900 px-3.5 py-2.5 rounded-xl outline-none"
          >
            <option value="ALL">All Screens</option>
            {screenOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
            <option value="COUNTER">Counter Pickup</option>
          </select>

          <button
            type="button"
            onClick={onRefresh}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshingOrders ? 'animate-spin text-[#E50914]' : ''}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'ALL', label: `All Orders (${orders.length})` },
          { id: 'NEW', label: `New Requests (${newOrdersCount})` },
          { id: 'PREPARING', label: `Preparing (${preparingCount})` },
          { id: 'ON_THE_WAY', label: `Out for Delivery (${onTheWayCount})` },
          { id: 'DELAYED', label: `Delayed >15m (${delayedOrdersCount})` },
          { id: 'DELIVERED', label: `Delivered (${deliveredCount})` },
          { id: 'CANCELLED', label: `Rejected (${rejectedCount})` }
        ].map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setSelectedStatusFilter(st.id)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              selectedStatusFilter === st.id
                ? 'bg-[#E50914] text-white shadow-sm'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredOrders.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-white border border-slate-200 rounded-3xl px-4 shadow-sm">
            <ShoppingBag className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="text-base font-extrabold text-slate-900 font-heading">
              No matching orders
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Incoming snack orders from scanned theatre seats will appear here immediately.
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isNew = order.order_status === 'PLACED';
            const isPreparing = ['ACCEPTED', 'PREPARING'].includes(order.order_status);
            const isOnTheWay = order.order_status === 'ON_THE_WAY';
            const isCompleted = order.order_status === 'DELIVERED';
            const isRejected = order.order_status === 'CANCELLED';
            const { elapsedMins, isDelayed } = getOrderDelayInfo(order, nowMs);

            return (
              <div
                key={order.id}
                className={`border rounded-2xl p-5 flex flex-col justify-between transition-all ${
                  isDelayed
                    ? 'bg-[#D90B16] border-red-900 text-white shadow-lg ring-2 ring-red-300'
                    : isNew
                    ? 'bg-white border-amber-400 ring-2 ring-amber-100 shadow-sm'
                    : isOnTheWay
                    ? 'bg-white border-red-300 ring-2 ring-red-50 shadow-sm'
                    : isCompleted
                    ? 'bg-white border-emerald-200 shadow-sm'
                    : isRejected
                    ? 'bg-white border-slate-200 opacity-75 shadow-sm'
                    : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div>
                  <div
                    className={`flex items-center justify-between gap-2 pb-3 border-b ${
                      isDelayed ? 'border-white/25' : 'border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-mono font-black tracking-wider ${
                          isDelayed ? 'text-white' : 'text-[#E50914]'
                        }`}
                      >
                        #{order.order_code}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          isDelayed ? 'text-red-100' : 'text-slate-400'
                        }`}
                      >
                        {new Date(order.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {isDelayed && (
                        <span className="text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider bg-white text-[#D90B16] border border-white flex items-center gap-1 shadow-xs">
                          <AlertTriangle className="w-3 h-3" />
                          <span>DELAYED • {elapsedMins}m</span>
                        </span>
                      )}

                      <span
                        className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider border ${
                          isDelayed
                            ? 'bg-red-950/60 text-white border-white/40'
                            : isCompleted
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isRejected
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : isOnTheWay
                            ? 'bg-red-50 text-[#E50914] border-red-200 animate-pulse'
                            : isNew
                            ? 'bg-amber-400 text-slate-950 border-amber-500'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {isNew
                          ? 'NEW ORDER'
                          : isRejected
                          ? 'REJECTED'
                          : order.order_status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>

                  {/* Seat Location Banner */}
                  <div
                    className={`my-3.5 p-3 rounded-xl border flex items-center gap-3 ${
                      isDelayed
                        ? 'bg-red-950/45 border-white/25'
                        : 'bg-red-50/70 border-red-200'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isDelayed ? 'bg-white text-[#D90B16]' : 'bg-[#E50914] text-white'
                      }`}
                    >
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider block leading-none mb-1 ${
                          isDelayed ? 'text-red-100' : 'text-[#E50914]'
                        }`}
                      >
                        {isSuperAdmin && activeTheatreId === 'ALL' && order.theatre_name
                          ? `${order.theatre_name} • ${
                              order.order_type === 'COUNTER' ? 'Counter' : 'Seat'
                            }`
                          : order.order_type === 'COUNTER'
                          ? 'Express Counter'
                          : 'Seat Location'}
                      </span>
                      <span
                        className={`text-sm font-extrabold truncate block ${
                          isDelayed ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {order.order_type === 'COUNTER'
                          ? 'Lobby Snack Counter'
                          : `${order.screen_name} • ${order.row_label} • ${order.seat_number}`}
                      </span>
                    </div>
                  </div>

                  {/* Customer Phone & Payment */}
                  <div
                    className={`flex items-center justify-between text-xs mb-3 px-0.5 ${
                      isDelayed ? 'text-red-100' : 'text-slate-500'
                    }`}
                  >
                    <span>
                      Customer:{' '}
                      <strong className={isDelayed ? 'text-white' : 'text-slate-900'}>
                        {order.customer_phone}
                      </strong>
                    </span>
                    <span
                      className={`font-extrabold px-2 py-0.5 rounded-md border text-[10px] ${
                        isDelayed
                          ? 'bg-white text-emerald-700 border-white'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      PAID ({order.payment_method || 'UPI'})
                    </span>
                  </div>

                  {/* Items List */}
                  <div
                    className={`rounded-xl p-3.5 border space-y-2 mb-4 ${
                      isDelayed
                        ? 'bg-red-950/45 border-white/25'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span
                      className={`text-[10px] uppercase tracking-wider font-bold block ${
                        isDelayed ? 'text-red-100' : 'text-slate-500'
                      }`}
                    >
                      Order Items
                    </span>
                    {order.items?.map((it, idx) => (
                      <div key={idx} className="flex justify-between gap-2 text-xs font-semibold">
                        <span className={isDelayed ? 'text-white' : 'text-slate-800'}>
                          <strong className={`mr-1.5 ${isDelayed ? 'text-amber-300' : 'text-[#E50914]'}`}>
                            {it.quantity}×
                          </strong>
                          {it.item_name}
                        </span>
                        <span className={`shrink-0 ${isDelayed ? 'text-red-100' : 'text-slate-600'}`}>
                          ₹{it.total_price}
                        </span>
                      </div>
                    ))}

                    <div
                      className={`pt-2 border-t flex justify-between items-center text-xs font-extrabold ${
                        isDelayed ? 'border-white/25 text-white' : 'border-slate-200 text-slate-900'
                      }`}
                    >
                      <span>Total Bill</span>
                      <span
                        className={`text-sm font-black ${
                          isDelayed ? 'text-amber-300' : 'text-[#E50914]'
                        }`}
                      >
                        ₹{order.total_amount}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div
                  className={`pt-3 border-t space-y-3 ${
                    isDelayed ? 'border-white/25' : 'border-slate-100'
                  }`}
                >
                  {isNew && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectReason('Unavailable at theatre kitchen');
                          setPendingAction({ type: 'reject', order });
                        }}
                        className={`py-2.5 border font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          isDelayed
                            ? 'bg-red-950/50 hover:bg-red-950/75 border-white/40 text-white'
                            : 'bg-slate-100 hover:bg-red-50 border-slate-200 hover:border-red-300 text-slate-700 hover:text-red-700'
                        }`}
                      >
                        <XCircle className={`w-4 h-4 ${isDelayed ? 'text-white' : 'text-[#E50914]'}`} />
                        <span>Reject</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPendingAction({ type: 'accept', order })}
                        className="py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>Accept Order</span>
                      </button>
                    </div>
                  )}

                  {isPreparing && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, 'ON_THE_WAY')}
                      className={`w-full py-2.5 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                        isDelayed
                          ? 'bg-white hover:bg-red-50 text-[#D90B16] font-black'
                          : 'bg-[#E50914] hover:bg-red-700 text-white'
                      }`}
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
                        setPendingAction({ type: 'deliver', order, pin });
                      }}
                      className={`w-full py-2.5 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                        isDelayed
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-white font-black border border-white/30'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Mark Delivered to Seat</span>
                    </button>
                  )}

                  {isCompleted && (
                    <div className="text-center py-1 text-xs text-emerald-700 font-bold flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4" />
                      <span>
                        Delivered to{' '}
                        {order.order_type === 'COUNTER' ? 'Counter' : order.seat_number}
                      </span>
                    </div>
                  )}

                  {isRejected && (
                    <div className="text-center py-1 text-xs text-red-600 font-bold flex items-center justify-center gap-1.5">
                      <XCircle className="w-4 h-4" />
                      <span>Order Rejected</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Accept / Reject / Deliver PIN Confirmation Popup */}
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
            onUpdateStatus(pendingAction.order.id, 'ACCEPTED');
          } else if (pendingAction.type === 'deliver') {
            if (deliveryPinInput !== pendingAction.pin) {
              setPinError('Entered PIN does not match. Please enter the exact 4-digit PIN.');
              return;
            }
            onUpdateStatus(pendingAction.order.id, 'DELIVERED');
          } else {
            onUpdateStatus(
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
