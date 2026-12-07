import React, { useState } from 'react';
import {
  Zap, CheckCircle2, AlertTriangle, XCircle, Building2,
  CreditCard, ShieldCheck, Calculator, Search, Settings,
  History, X, Plus, IndianRupee
} from 'lucide-react';

function formatINR(val) {
  return `₹${Math.round(parseFloat(val || 0)).toLocaleString('en-IN')}`;
}

function calcAutoLimit(price, pct) {
  const p = parseFloat(price);
  const c = parseFloat(pct);
  if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(c) || c <= 0) return 0;
  return Math.round(p / (c / 100));
}

function getStatusBadge(status) {
  switch (status) {
    case 'EXPIRED':
      return {
        label: 'EXPIRED',
        pill: 'bg-red-50 text-[#E50914] border-red-200',
        bar: 'bg-[#E50914]'
      };
    case 'EXPIRING_SOON':
      return {
        label: 'EXPIRING SOON',
        pill: 'bg-amber-50 text-amber-800 border-amber-300',
        bar: 'bg-amber-500'
      };
    case 'ACTIVE':
      return {
        label: 'ACTIVE',
        pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        bar: 'bg-emerald-500'
      };
    default:
      return {
        label: 'NO PLAN',
        pill: 'bg-slate-100 text-slate-600 border-slate-300',
        bar: 'bg-slate-400'
      };
  }
}

/**
 * Super Admin Command Center to monitor every theatre's recharge balance, usage alerts,
 * revenue totals, and process preset or custom/manual recharges across theatres.
 */
export default function RechargeMonitorTab({
  theatres = [],
  activeTheatreId = 'ALL',
  onChangeTheatreFilter,
  plans = [],
  platformSettings = {
    default_commission_percent: 5,
    warning_threshold_percent: 80,
    block_orders_on_expiry: true,
    order_count_rule: 'PAID_NON_CANCELLED'
  },
  rechargeData = { statuses: [], summary: {} },
  rechargeHistory = [],
  onProcessRecharge,
  onRazorpayRecharge,
  onGoToSettings
}) {
  const statuses = rechargeData?.statuses || [];
  const summary = rechargeData?.summary || {};
  const activePlans = plans.filter((p) => p.is_active !== false);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [historyTheatreFilter, setHistoryTheatreFilter] = useState('ALL');
  const [historyGatewayFilter, setHistoryGatewayFilter] = useState('ALL');

  // Admin Recharge / Credit Modal
  const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false);
  const [modalTheatreId, setModalTheatreId] = useState('');
  const [modalMode, setModalMode] = useState('PRESET'); // 'PRESET' | 'CUSTOM'
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('1999');
  const [customPct, setCustomPct] = useState(
    String(platformSettings?.default_commission_percent || 5)
  );
  const [isManualLimit, setIsManualLimit] = useState(false);
  const [manualLimitValue, setManualLimitValue] = useState('40000');
  const [gatewayType, setGatewayType] = useState('MANUAL_ADMIN');
  const [paymentRef, setPaymentRef] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredStatuses = statuses.filter((st) => {
    const matchesStatus = statusFilter === 'ALL' ? true : st.status === statusFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch = !q
      ? true
      : st.theatre_name?.toLowerCase().includes(q) ||
        st.theatre_location?.toLowerCase().includes(q) ||
        st.plan_name?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const filteredHistory = rechargeHistory.filter((item) => {
    const matchesTheatre =
      historyTheatreFilter === 'ALL' ||
      String(item.theatre_id) === String(historyTheatreFilter);
    const matchesGateway =
      historyGatewayFilter === 'ALL'
        ? true
        : historyGatewayFilter === 'RAZORPAY'
        ? String(item.payment_gateway || '').startsWith('RAZORPAY')
        : item.payment_gateway === historyGatewayFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch = !q
      ? true
      : item.theatre_name?.toLowerCase().includes(q) ||
        item.plan_name?.toLowerCase().includes(q) ||
        item.payment_reference?.toLowerCase().includes(q);
    return matchesTheatre && matchesGateway && matchesSearch;
  });

  const todayRecharged = rechargeHistory
    .filter((r) => new Date(r.created_at).toDateString() === new Date().toDateString())
    .reduce((acc, r) => acc + parseFloat(r.plan_price || 0), 0);

  const openModalForTheatre = (tId) => {
    setModalTheatreId(String(tId || theatres[0]?.id || ''));
    setModalMode(activePlans.length > 0 ? 'PRESET' : 'CUSTOM');
    setSelectedPlanId(activePlans[0]?.id ? String(activePlans[0].id) : '');
    setCustomName('');
    setCustomPrice('1999');
    setCustomPct(String(platformSettings?.default_commission_percent || 5));
    setIsManualLimit(false);
    setManualLimitValue(
      String(calcAutoLimit(1999, platformSettings?.default_commission_percent || 5) || 40000)
    );
    setGatewayType('MANUAL_ADMIN');
    setPaymentRef('');
    setAdminNotes('');
    setIsRechargeModalOpen(true);
  };

  const selectedPlanObj = activePlans.find((p) => String(p.id) === String(selectedPlanId));
  const targetTheatreStatus = statuses.find(
    (s) => String(s.theatre_id) === String(modalTheatreId)
  );
  const autoCustomLimit = calcAutoLimit(customPrice, customPct);
  const effectiveCustomLimit = isManualLimit
    ? Math.max(0, parseFloat(manualLimitValue || 0) || 0)
    : autoCustomLimit;

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!modalTheatreId || isSubmitting) return;
    if (modalMode === 'PRESET' && !selectedPlanObj) return;
    if (modalMode === 'CUSTOM' && (!effectiveCustomLimit || effectiveCustomLimit <= 0)) return;

    setIsSubmitting(true);
    try {
      const payload = {
        theatre_id: parseInt(modalTheatreId, 10),
        plan_id: modalMode === 'PRESET' ? selectedPlanObj.id : null,
        is_custom_manual: modalMode === 'CUSTOM',
        custom_plan_name: modalMode === 'CUSTOM' ? customName.trim() || undefined : undefined,
        custom_price: modalMode === 'CUSTOM' ? parseFloat(customPrice) : undefined,
        commission_percent:
          modalMode === 'CUSTOM'
            ? parseFloat(customPct)
            : parseFloat(selectedPlanObj.commission_percent),
        order_limit_amount:
          modalMode === 'CUSTOM'
            ? effectiveCustomLimit
            : parseFloat(selectedPlanObj.order_limit_amount),
        is_manual_limit: modalMode === 'CUSTOM' ? isManualLimit : false,
        payment_gateway: gatewayType,
        payment_reference: paymentRef.trim() || undefined,
        notes: adminNotes.trim() || `Credited by Super Admin (${gatewayType})`
      };

      if (gatewayType === 'RAZORPAY' && onRazorpayRecharge) {
        setIsRechargeModalOpen(false);
        await onRazorpayRecharge(payload);
        return;
      }

      const ok = await onProcessRecharge(payload);
      if (ok) setIsRechargeModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#E50914]" />
              <span>Super Admin — Theatres Recharge Monitor</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-50 text-[#E50914] border border-red-200">
              PLATFORM OVERVIEW
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor every theatre’s active plan quota, expiring alerts, platform recharge revenue & issue instant manual/Razorpay credits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {theatres.length > 0 && (
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2">
              <Building2 className="w-3.5 h-3.5 text-[#E50914]" />
              <select
                value={activeTheatreId}
                onChange={(e) => onChangeTheatreFilter?.(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-slate-900 outline-none cursor-pointer"
              >
                <option value="ALL">All Theatres ({theatres.length})</option>
                {theatres.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {onGoToSettings && (
            <button
              type="button"
              onClick={onGoToSettings}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-extrabold text-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[#E50914]" />
              <span>Manage Plans & Rules</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openModalForTheatre(activeTheatreId !== 'ALL' ? activeTheatreId : theatres[0]?.id)}
            className="px-4 py-2 rounded-xl bg-[#E50914] hover:bg-red-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Recharge / Credit Theatre</span>
          </button>
        </div>
      </div>

      {/* Platform KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Platform Recharge Revenue
          </span>
          <span className="text-2xl font-black text-slate-900 font-heading mt-1 block">
            {formatINR(summary.total_recharged_amount || 0)}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            Today: {formatINR(todayRecharged)} • {summary.total_recharges || 0} txns
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Healthy Active Theatres
          </span>
          <span className="text-2xl font-black text-emerald-600 font-heading mt-1 block">
            {summary.active_count || 0}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            Below {platformSettings.warning_threshold_percent}% alert limit
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Expiring Soon Alert
          </span>
          <span className="text-2xl font-black text-amber-600 font-heading mt-1 block">
            {summary.expiring_soon_count || 0}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            At ≥ {platformSettings.warning_threshold_percent}% order quota used
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Expired / No Plan
          </span>
          <span className="text-2xl font-black text-[#E50914] font-heading mt-1 block">
            {(summary.expired_count || 0) + (summary.no_plan_count || 0)}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {summary.expired_count || 0} expired • {summary.no_plan_count || 0} unassigned
          </span>
        </div>
      </div>

      {/* Filters + Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'ALL', label: `All (${statuses.length})` },
            { id: 'EXPIRED', label: `Expired (${summary.expired_count || 0})` },
            { id: 'EXPIRING_SOON', label: `Expiring Soon (${summary.expiring_soon_count || 0})` },
            { id: 'ACTIVE', label: `Active (${summary.active_count || 0})` },
            { id: 'NO_PLAN', label: `No Plan (${summary.no_plan_count || 0})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors border ${
                statusFilter === tab.id
                  ? 'bg-[#E50914] text-white border-[#E50914]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search theatre, plan, or ref ID..."
            className="w-full bg-transparent text-xs text-slate-900 outline-none"
          />
        </div>
      </div>

      {/* All Theatres Quota Status Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 font-heading">
              Live Theatre Quota & Expiry Status ({filteredStatuses.length})
            </h3>
            <p className="text-xs text-slate-500">
              Count rule: <strong className="text-slate-700">{platformSettings.order_count_rule}</strong> • Expiry blocking:{' '}
              <strong className="text-slate-700">
                {platformSettings.block_orders_on_expiry ? 'Enabled' : 'Grace Mode (Alert Only)'}
              </strong>
            </p>
          </div>
        </div>

        {filteredStatuses.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No theatres match the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Theatre</th>
                  <th className="py-3 px-4">Current Plan</th>
                  <th className="py-3 px-4">Orders (Cycle)</th>
                  <th className="py-3 px-4">Customer Order Quota Usage</th>
                  <th className="py-3 px-4">Remaining</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStatuses.map((st) => {
                  const badge = getStatusBadge(st.status);
                  return (
                    <tr key={st.theatre_id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-black text-slate-900">{st.theatre_name}</p>
                        <p className="text-[11px] text-slate-500">{st.theatre_location}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-800">{st.plan_name}</p>
                        {st.has_plan && (
                          <p className="text-[11px] text-slate-500">
                            {formatINR(st.plan_price)} @ {st.commission_percent}%
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-700">
                        {st.orders_in_cycle} orders
                      </td>
                      <td className="py-3.5 px-4 min-w-[210px]">
                        <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                          <span className="text-slate-900">
                            {formatINR(st.used_amount)} / {formatINR(st.effective_limit_amount)}
                          </span>
                          <span className="text-slate-600">{st.usage_percent}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${badge.bar}`}
                            style={{ width: `${Math.min(100, st.usage_percent)}%` }}
                          />
                        </div>
                        {st.carryover_amount > 0 && (
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            Includes {formatINR(st.carryover_amount)} carryover
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-900">
                        {formatINR(st.remaining_amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black border ${badge.pill}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setHistoryTheatreFilter(String(st.theatre_id))}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
                        >
                          Ledger
                        </button>
                        <button
                          type="button"
                          onClick={() => openModalForTheatre(st.theatre_id)}
                          className="px-3 py-1.5 rounded-lg bg-[#E50914] hover:bg-red-700 text-white font-extrabold text-[11px] cursor-pointer"
                        >
                          + Recharge
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Platform-Wide Recharge Ledger */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm sm:text-base font-black text-slate-900 font-heading flex items-center gap-2">
            <History className="w-4 h-4 text-[#E50914]" />
            <span>Platform Recharge Ledger ({filteredHistory.length})</span>
          </h3>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={historyTheatreFilter}
              onChange={(e) => setHistoryTheatreFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 font-bold text-slate-800 outline-none cursor-pointer"
            >
              <option value="ALL">All Theatres Ledger</option>
              {theatres.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name}
                </option>
              ))}
            </select>

            <select
              value={historyGatewayFilter}
              onChange={(e) => setHistoryGatewayFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 font-bold text-slate-800 outline-none cursor-pointer"
            >
              <option value="ALL">All Payment Modes</option>
              <option value="RAZORPAY">Razorpay (Test / Live)</option>
              <option value="MANUAL_ADMIN">Admin Manual Credit</option>
            </select>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No recharge transactions found for the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Theatre</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Paid</th>
                  <th className="py-3 px-4">Rate %</th>
                  <th className="py-3 px-4">Order Quota Granted</th>
                  <th className="py-3 px-4">Gateway / Ref / By</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {new Date(item.created_at).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{item.theatre_name}</td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-800">{item.plan_name}</span>
                      {item.is_custom_manual && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-[9px] font-bold text-slate-600">
                          CUSTOM
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900">
                      {formatINR(item.plan_price)}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700">
                      {item.commission_percent}%
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-black text-emerald-700">
                        {formatINR(item.order_limit_amount + (item.carryover_amount || 0))}
                      </span>
                      {item.carryover_amount > 0 && (
                        <span className="text-[10px] text-slate-500 block">
                          ({formatINR(item.order_limit_amount)} + {formatINR(item.carryover_amount)} carryover)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[11px]">
                      <span className="font-bold text-slate-800 block">{item.payment_gateway}</span>
                      <span className="text-slate-500 font-mono block">{item.payment_reference}</span>
                      {item.activated_by_name && (
                        <span className="text-[10px] text-slate-500">By {item.activated_by_name}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${
                          item.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : item.status === 'EXPIRED'
                            ? 'bg-red-50 text-[#E50914] border-red-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Super Admin Recharge / Manual Credit Modal */}
      {isRechargeModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsRechargeModalOpen(false)}
        >
          <form
            onSubmit={handleModalSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 space-y-4 text-xs shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 font-heading">
                  Recharge or Credit Theatre
                </h3>
                <p className="text-[11px] text-slate-500">
                  Apply any dynamic plan or custom percentage/manual quota directly
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRechargeModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-slate-700 font-bold block mb-1">Select Theatre</label>
              <select
                required
                value={modalTheatreId}
                onChange={(e) => setModalTheatreId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-extrabold outline-none cursor-pointer"
              >
                {theatres.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name} ({t.location})
                  </option>
                ))}
              </select>
            </div>

            {/* Preset Plan vs Custom/Manual Tabs */}
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setModalMode('PRESET')}
                className={`py-2 rounded-lg font-extrabold cursor-pointer transition-colors ${
                  modalMode === 'PRESET'
                    ? 'bg-white text-[#E50914] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Preset Plan
              </button>
              <button
                type="button"
                onClick={() => setModalMode('CUSTOM')}
                className={`py-2 rounded-lg font-extrabold cursor-pointer transition-colors ${
                  modalMode === 'CUSTOM'
                    ? 'bg-white text-[#E50914] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Custom / Manual Entry
              </button>
            </div>

            {modalMode === 'PRESET' ? (
              <div className="space-y-2">
                <label className="text-slate-700 font-bold block">Select Active Plan</label>
                <div className="grid grid-cols-1 gap-2">
                  {activePlans.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlanId(String(p.id))}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                        String(selectedPlanId) === String(p.id)
                          ? 'bg-red-50 border-[#E50914]'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div>
                        <span className="font-black text-slate-900 block">{p.name}</span>
                        <span className="text-[11px] text-slate-500">
                          {p.commission_percent}% rate → {formatINR(p.order_limit_amount)} order limit
                        </span>
                      </div>
                      <span className="font-black text-[#E50914] text-sm">
                        {formatINR(p.price)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <div>
                  <label className="text-slate-700 font-bold block mb-1">Custom Pack Label</label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Special Corporate Deal"
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-700 font-bold block mb-1">Price (₹)</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={customPrice}
                      onChange={(e) => setCustomPrice(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-black outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-slate-700 font-bold block mb-1">Commission (%)</label>
                    <input
                      type="number"
                      min="0.1"
                      max="100"
                      step="0.1"
                      required
                      value={customPct}
                      onChange={(e) => setCustomPct(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-black outline-none"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isManualLimit}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsManualLimit(checked);
                      if (checked) setManualLimitValue(String(autoCustomLimit || 40000));
                    }}
                    className="rounded border-slate-300 text-[#E50914]"
                  />
                  <span>Manually enter Order Limit (Auto: {formatINR(autoCustomLimit)})</span>
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  readOnly={!isManualLimit}
                  value={isManualLimit ? manualLimitValue : autoCustomLimit}
                  onChange={(e) => setManualLimitValue(e.target.value)}
                  className={`w-full rounded-xl p-2.5 font-black text-sm outline-none border ${
                    isManualLimit
                      ? 'bg-white border-amber-400 text-slate-900'
                      : 'bg-slate-100 border-slate-200 text-emerald-700 cursor-not-allowed'
                  }`}
                />
              </div>
            )}

            {targetTheatreStatus?.remaining_amount > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900">
                Existing {formatINR(targetTheatreStatus.remaining_amount)} remaining quota will automatically carry forward into this recharge cycle.
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-700 font-bold block mb-1">Payment Mode</label>
                <select
                  value={gatewayType}
                  onChange={(e) => setGatewayType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-bold text-slate-800 outline-none cursor-pointer"
                >
                  <option value="MANUAL_ADMIN">Admin Manual / Offline Credit</option>
                  <option value="RAZORPAY">Razorpay Checkout ({platformSettings?.razorpay_mode || 'TEST'})</option>
                </select>
              </div>
              <div>
                <label className="text-slate-700 font-bold block mb-1">Reference / UTR (Optional)</label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="UTR / Receipt #"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-700 font-bold block mb-1">Notes (Optional)</label>
              <input
                type="text"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Reason or payment confirmation note"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsRechargeModalOpen(false)}
                className="py-3 rounded-xl bg-slate-100 hover:bg-slate-200 font-extrabold text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="py-3 rounded-xl bg-[#E50914] hover:bg-red-700 text-white font-black shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSubmitting ? 'Applying...' : 'Activate Quota'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
