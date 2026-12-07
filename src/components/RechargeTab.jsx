import React, { useState } from 'react';
import {
  Zap, CheckCircle2, AlertTriangle, XCircle,
  CreditCard, ShieldCheck, Sparkles, History, X
} from 'lucide-react';

function formatINR(val) {
  const num = parseFloat(val || 0);
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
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
 * Single-Theatre Recharge & Plan Quota module (strictly isolated to the signed-in theatre).
 * Theatre users can only select and pay for active plans configured by Super Admin.
 */
export default function RechargeTab({
  currentUser,
  plans = [],
  platformSettings = {
    default_commission_percent: 5,
    warning_threshold_percent: 80,
    block_orders_on_expiry: true,
    order_count_rule: 'PAID_NON_CANCELLED'
  },
  rechargeData = { statuses: [], summary: {} },
  rechargeHistory = [],
  onRazorpayRecharge
}) {
  const statuses = rechargeData?.statuses || [];
  const summary = rechargeData?.summary || {};
  const activePlans = plans.filter((p) => p.is_active !== false);

  const ownStatus =
    statuses.find((s) => String(s.theatre_id) === String(currentUser?.theatre_id)) ||
    statuses[0] ||
    null;

  // Plan confirmation modal before opening Razorpay popup
  const [checkoutPayload, setCheckoutPayload] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openPlanCheckout = (plan) => {
    if (!currentUser?.theatre_id) return;
    setCheckoutPayload({
      theatre_id: currentUser.theatre_id,
      plan_id: plan.id,
      label: plan.name,
      price: parseFloat(plan.price),
      commission_percent: parseFloat(plan.commission_percent),
      order_limit_amount: parseFloat(plan.order_limit_amount)
    });
  };

  const handleConfirmRecharge = async () => {
    if (!checkoutPayload || isSubmitting || !onRazorpayRecharge) return;
    const payloadToPay = {
      theatre_id: parseInt(checkoutPayload.theatre_id, 10),
      plan_id: checkoutPayload.plan_id,
      is_custom_manual: false
    };
    setCheckoutPayload(null);
    setIsSubmitting(true);
    try {
      await onRazorpayRecharge(payloadToPay);
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusBadge = getStatusBadge(ownStatus?.status || 'NO_PLAN');

  return (
    <div className="space-y-6">
      {/* Single-Theatre Header Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#E50914]" />
            <span>{currentUser?.theatre_name || 'Theatre'} — Recharge & Plan Quota</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track your customer order volume quota, select a recharge plan, and pay via Razorpay
          </p>
        </div>

        <span className={`px-3 py-1.5 rounded-full text-xs font-black border ${statusBadge.pill}`}>
          {statusBadge.label}
        </span>
      </div>

      {/* Single-Theatre KPI Cards (No Cross-Theatre Metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Active Plan
          </span>
          <span className="text-lg font-black text-slate-900 font-heading mt-1 block truncate">
            {ownStatus?.has_plan ? ownStatus.plan_name : 'No Active Plan'}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {ownStatus?.has_plan
              ? `${formatINR(ownStatus.plan_price)} @ ${ownStatus.commission_percent}%`
              : 'Select a plan below'}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Order Quota Used
          </span>
          <span className="text-2xl font-black text-slate-900 font-heading mt-1 block">
            {formatINR(ownStatus?.used_amount || 0)}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {ownStatus?.has_plan
              ? `${ownStatus.usage_percent}% of ${formatINR(ownStatus.effective_limit_amount)}`
              : '0% used'}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Remaining Quota
          </span>
          <span
            className={`text-2xl font-black font-heading mt-1 block ${
              ownStatus?.is_expired
                ? 'text-[#E50914]'
                : ownStatus?.is_expiring_soon
                ? 'text-amber-600'
                : 'text-emerald-600'
            }`}
          >
            {formatINR(ownStatus?.remaining_amount || 0)}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            Alert at {platformSettings.warning_threshold_percent}% usage
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Total Recharged
          </span>
          <span className="text-2xl font-black text-slate-900 font-heading mt-1 block">
            {formatINR(summary.total_recharged_amount || 0)}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {summary.total_recharges || 0} recharge(s) completed
          </span>
        </div>
      </div>

      {/* Theatre Quota Progress Hero Card */}
      {ownStatus && (
        <div
          className={`rounded-2xl border p-5 sm:p-6 shadow-sm bg-white ${
            ownStatus.is_expired
              ? 'border-red-300'
              : ownStatus.is_expiring_soon
              ? 'border-amber-300'
              : 'border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 font-heading">
                {ownStatus.has_plan
                  ? `${ownStatus.plan_name} — ${formatINR(ownStatus.plan_price)} (${ownStatus.commission_percent}% Model)`
                  : 'Activate Your First Recharge Plan'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {ownStatus.has_plan
                  ? `${ownStatus.orders_in_cycle} qualifying customer order(s) counted in current cycle${
                      ownStatus.carryover_amount > 0
                        ? ` • Includes ${formatINR(ownStatus.carryover_amount)} carried over balance`
                        : ''
                    }`
                  : 'Choose one of the available Seatbae recharge plans below to activate your order quota.'}
              </p>
            </div>

            {ownStatus.has_plan && (
              <div className="text-right">
                <span className="text-[11px] font-bold text-slate-500 uppercase block">
                  Cycle Limit
                </span>
                <span className="text-xl font-black text-slate-900 font-heading">
                  {formatINR(ownStatus.effective_limit_amount)}
                </span>
              </div>
            )}
          </div>

          {ownStatus.has_plan && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-slate-700">
                  Used: {formatINR(ownStatus.used_amount)} / {formatINR(ownStatus.effective_limit_amount)}
                </span>
                <span className="text-slate-900">{ownStatus.usage_percent}% Used</span>
              </div>
              <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                <div
                  className={`h-full rounded-full transition-all ${statusBadge.bar}`}
                  style={{ width: `${Math.min(100, ownStatus.usage_percent)}%` }}
                />
              </div>
            </div>
          )}

          {ownStatus.is_expired && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-800 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-[#E50914] shrink-0" />
              <span>
                Your recharge plan limit has been reached! Please select a plan below to resume uninterrupted seat ordering.
              </span>
            </div>
          )}

          {ownStatus.is_expiring_soon && (
            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Your plan is getting expired ({ownStatus.usage_percent}% used). Recharge now — your remaining{' '}
                {formatINR(ownStatus.remaining_amount)} automatically carries forward!
              </span>
            </div>
          )}
        </div>
      )}

      {/* Super Admin-Configured Plans Selection Grid (Full Width, No Manual Entry) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-black text-slate-900 font-heading flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#E50914]" />
            <span>Select a Recharge Plan</span>
          </h3>
          <span className="text-[11px] font-bold text-slate-500">
            Instant activation via Razorpay
          </span>
        </div>

        {activePlans.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
            No recharge plans are currently active. Please contact Seatbae Super Admin.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activePlans.map((plan) => (
              <div
                key={plan.id}
                className={`bg-white rounded-2xl border p-5 flex flex-col justify-between shadow-sm transition-all ${
                  plan.is_popular
                    ? 'border-[#E50914] ring-1 ring-red-100'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-black text-slate-900 font-heading">
                      {plan.name}
                    </h4>
                    {plan.is_popular && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-50 text-[#E50914] border border-red-200">
                        POPULAR
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-slate-900 font-heading">
                      {formatINR(plan.price)}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      ({plan.commission_percent}% rate)
                    </span>
                  </div>

                  <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                      Customer Order Sales Limit
                    </span>
                    <span className="text-lg font-black text-emerald-700 font-heading mt-0.5 block">
                      {formatINR(plan.order_limit_amount)}
                    </span>
                  </div>

                  {plan.description && (
                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                      {plan.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openPlanCheckout(plan)}
                  className="mt-5 w-full py-2.5 rounded-xl bg-[#E50914] hover:bg-red-700 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Select & Pay {formatINR(plan.price)}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* My Theatre Recharge History */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-black text-slate-900 font-heading flex items-center gap-2">
            <History className="w-4 h-4 text-[#E50914]" />
            <span>Your Recharge History</span>
          </h3>
          <span className="text-[11px] font-bold text-slate-500">
            {rechargeHistory.length} transaction(s)
          </span>
        </div>

        {rechargeHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No recharges completed yet for your theatre.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Amount Paid</th>
                  <th className="py-3 px-4">Rate %</th>
                  <th className="py-3 px-4">Order Quota Granted</th>
                  <th className="py-3 px-4">Payment Ref</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rechargeHistory.map((item) => (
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
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {item.plan_name}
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
                    <td className="py-3 px-4 text-[11px] font-mono text-slate-600">
                      {item.payment_reference}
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

      {/* Razorpay-Ready Checkout Modal */}
      {checkoutPayload && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCheckoutPayload(null)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                  RAZORPAY SECURE CHECKOUT ({platformSettings?.razorpay_mode || 'TEST'})
                </span>
                <h3 className="text-lg font-black text-slate-900 font-heading mt-1.5">
                  Confirm Plan Recharge
                </h3>
                <p className="text-xs text-slate-500">
                  Theatre: <strong className="text-slate-800">{currentUser?.theatre_name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPayload(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-bold">Plan</span>
                <span className="text-slate-900 font-black">{checkoutPayload.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-bold">Rate</span>
                <span className="text-slate-900 font-bold">{checkoutPayload.commission_percent}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-bold">New Order Sales Quota</span>
                <span className="text-emerald-700 font-black">
                  {formatINR(checkoutPayload.order_limit_amount)}
                </span>
              </div>
              {ownStatus?.remaining_amount > 0 && (
                <div className="flex justify-between text-amber-800">
                  <span className="font-bold">+ Carryover Balance</span>
                  <span className="font-black">{formatINR(ownStatus.remaining_amount)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                <span className="font-black text-slate-900">Total Payable</span>
                <span className="font-black text-[#E50914] text-lg">
                  {formatINR(checkoutPayload.price)}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                Opens official Razorpay payment gateway (UPI, Cards, NetBanking & Wallets). Your quota activates immediately after signature verification.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCheckoutPayload(null)}
                className="py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || platformSettings?.razorpay_enabled === false}
                onClick={handleConfirmRecharge}
                className="py-3 rounded-xl bg-[#E50914] hover:bg-red-700 disabled:opacity-60 text-xs font-black text-white shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'Opening Razorpay...'
                    : `Pay ${formatINR(checkoutPayload.price)} via Razorpay`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
