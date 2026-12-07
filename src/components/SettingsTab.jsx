import React, { useState, useEffect } from 'react';
import {
  Save, AlertCircle, Sliders, Plus, Edit3, Trash2,
  Zap, Check, X, ShieldCheck, Building2, CreditCard, Eye, EyeOff
} from 'lucide-react';
import {
  extractIndiaDigits,
  isValidIndia10Digits,
  formatIndiaPhone,
  handleNumericKeyDown
} from '../utils/phone';

function formatINR(val) {
  return `₹${Math.round(parseFloat(val || 0)).toLocaleString('en-IN')}`;
}

function calcAutoLimit(price, pct) {
  const p = parseFloat(price);
  const c = parseFloat(pct);
  if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(c) || c <= 0) return 0;
  return Math.round(p / (c / 100));
}

export default function SettingsTab({
  currentUser,
  theatres = [],
  activeTheatreId = 'ALL',
  onChangeTheatreFilter,
  theatreInfo,
  setTheatreInfo,
  onSaveSettings,
  platformSettings = {
    default_commission_percent: 5,
    warning_threshold_percent: 80,
    block_orders_on_expiry: true,
    require_active_plan: false,
    order_count_rule: 'PAID_NON_CANCELLED',
    custom_fee_name: '',
    custom_fee_amount: 0,
    razorpay_key_id: 'rzp_test_U84mk0LZSxL22Q',
    razorpay_key_secret: '5E5hUNC2At9qpiCC7ujlgtlS',
    razorpay_mode: 'TEST',
    razorpay_enabled: true
  },
  rechargePlans = [],
  onSavePlatformSettings,
  onSaveRechargePlan,
  onDeleteRechargePlan
}) {
  const isSuperAdmin = Boolean(currentUser?.is_super_admin);
  const [subTab, setSubTab] = useState(isSuperAdmin ? 'billing' : 'theatre');
  const [phoneError, setPhoneError] = useState('');

  const [showRzpSecret, setShowRzpSecret] = useState(false);

  // Platform settings local form state (Super Admin)
  const [platformForm, setPlatformForm] = useState(platformSettings);
  useEffect(() => {
    setPlatformForm({
      default_commission_percent: platformSettings?.default_commission_percent ?? 5,
      warning_threshold_percent: platformSettings?.warning_threshold_percent ?? 80,
      block_orders_on_expiry: platformSettings?.block_orders_on_expiry ?? true,
      require_active_plan: platformSettings?.require_active_plan ?? false,
      order_count_rule: platformSettings?.order_count_rule || 'PAID_NON_CANCELLED',
      custom_fee_name: platformSettings?.custom_fee_name || '',
      custom_fee_amount: platformSettings?.custom_fee_amount ?? 0,
      razorpay_key_id: platformSettings?.razorpay_key_id || '',
      razorpay_key_secret: platformSettings?.razorpay_key_secret || '',
      razorpay_mode: platformSettings?.razorpay_mode || 'TEST',
      razorpay_enabled: platformSettings?.razorpay_enabled !== false
    });
  }, [platformSettings]);

  // Add/Edit Plan Modal state
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState({
    name: '',
    price: '1999',
    commission_percent: '5',
    is_manual_limit: false,
    order_limit_amount: '40000',
    description: '',
    is_popular: false,
    is_active: true,
    display_order: '0'
  });

  const phoneDigits = extractIndiaDigits(theatreInfo?.phone || '');

  const handleTheatreSubmit = (e) => {
    e.preventDefault();
    if (!isValidIndia10Digits(phoneDigits)) {
      setPhoneError('Support Phone must be an exact 10-digit Indian number (+91).');
      return;
    }
    setPhoneError('');
    setTheatreInfo({ ...theatreInfo, phone: formatIndiaPhone(phoneDigits) });
    onSaveSettings(e, formatIndiaPhone(phoneDigits));
  };

  const handlePlatformSubmit = async (e) => {
    e.preventDefault();
    if (onSavePlatformSettings) {
      await onSavePlatformSettings(platformForm);
    }
  };

  const openAddPlan = () => {
    const defPct = String(platformForm.default_commission_percent || 5);
    const autoLim = calcAutoLimit(1999, defPct);
    setEditingPlan(null);
    setPlanForm({
      name: '',
      price: '1999',
      commission_percent: defPct,
      is_manual_limit: false,
      order_limit_amount: String(autoLim),
      description: '',
      is_popular: false,
      is_active: true,
      display_order: String(rechargePlans.length + 1)
    });
    setIsPlanModalOpen(true);
  };

  const openEditPlan = (plan) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name || '',
      price: String(plan.price ?? ''),
      commission_percent: String(plan.commission_percent ?? 5),
      is_manual_limit: Boolean(plan.is_manual_limit),
      order_limit_amount: String(plan.order_limit_amount ?? ''),
      description: plan.description || '',
      is_popular: Boolean(plan.is_popular),
      is_active: plan.is_active !== false,
      display_order: String(plan.display_order ?? 0)
    });
    setIsPlanModalOpen(true);
  };

  const modalAutoLimit = calcAutoLimit(planForm.price, planForm.commission_percent);

  const handlePlanSubmit = async (e) => {
    e.preventDefault();
    if (!onSaveRechargePlan) return;
    const payload = {
      name: planForm.name.trim(),
      price: parseFloat(planForm.price),
      commission_percent: parseFloat(planForm.commission_percent),
      is_manual_limit: Boolean(planForm.is_manual_limit),
      order_limit_amount: planForm.is_manual_limit
        ? parseFloat(planForm.order_limit_amount)
        : modalAutoLimit,
      description: planForm.description.trim(),
      is_popular: Boolean(planForm.is_popular),
      is_active: Boolean(planForm.is_active),
      display_order: parseInt(planForm.display_order || 0, 10) || 0
    };
    const ok = await onSaveRechargePlan(payload, editingPlan?.id || null);
    if (ok) {
      setIsPlanModalOpen(false);
    }
  };

  const targetTheatreId = isSuperAdmin
    ? activeTheatreId !== 'ALL'
      ? activeTheatreId
      : theatres[0]?.id
      ? String(theatres[0].id)
      : ''
    : String(currentUser?.theatre_id || '');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#E50914]" />
            <span>
              {isSuperAdmin
                ? 'Platform Settings, Dynamic Plans & Theatre Config'
                : 'Theatre Profile & Configuration'}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isSuperAdmin
              ? 'Set dynamic recharge pricing plans (e.g., ₹1,999 / ₹4,999 / ₹7,999), commission %, expiry behavior, and theatre charges'
              : 'Manage theatre branding, taxes, and delivery charges shown on the customer app'}
          </p>
        </div>

        {isSuperAdmin && (
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setSubTab('billing')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                subTab === 'billing'
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Recharge Plans & Rules
            </button>
            <button
              type="button"
              onClick={() => setSubTab('theatre')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                subTab === 'theatre'
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Theatre Profile & Tax
            </button>
          </div>
        )}
      </div>

      {/* Super Admin Section 1: Website Custom Fee + Dynamic Recharge Plans & Commission Rules */}
      {isSuperAdmin && subTab === 'billing' && (
        <div className="space-y-6">
          {/* Custom Website Cart Fee / Tax Card */}
          <form
            onSubmit={handlePlatformSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 font-heading">
                  Website Checkout Fee / Custom Tax
                </h3>
                <p className="text-[11px] text-slate-500">
                  Set a custom fee or tax name and rupee amount (₹) to add to every customer’s final cart bill on the website
                </p>
              </div>
              {parseFloat(platformForm.custom_fee_amount || 0) > 0 ? (
                <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-[11px]">
                  Website Cart Line: {(platformForm.custom_fee_name || '').trim() || 'Platform Fee'} (+₹
                  {parseFloat(platformForm.custom_fee_amount || 0)})
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold text-[11px]">
                  Inactive (₹0)
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
              <div>
                <label className="text-slate-700 font-bold block mb-1.5">
                  Custom Fee / Tax Name
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={platformForm.custom_fee_name || ''}
                  onChange={(e) =>
                    setPlatformForm({ ...platformForm, custom_fee_name: e.target.value })
                  }
                  placeholder="e.g. Platform Fee, Convenience Fee, Service Tax"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 font-bold outline-none"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1.5">
                  Amount to Add in Final Cart (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={platformForm.custom_fee_amount ?? 0}
                  onChange={(e) =>
                    setPlatformForm({
                      ...platformForm,
                      custom_fee_amount: e.target.value === '' ? 0 : parseFloat(e.target.value)
                    })
                  }
                  placeholder="0"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 font-black outline-none"
                />
              </div>

              <button
                type="submit"
                className="py-3 px-5 bg-[#E50914] hover:bg-red-700 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Website Fee</span>
              </button>
            </div>
          </form>

          {/* Dynamic Razorpay Payment Gateway Keys Card */}
          <form
            onSubmit={handlePlatformSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#E50914]" />
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 font-heading">
                    Razorpay Payment Gateway Keys (Dynamic)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Used by all theatre owners to recharge their plans via Razorpay Checkout
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full font-black text-[10px] border ${
                    platformForm.razorpay_mode === 'LIVE'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}
                >
                  {platformForm.razorpay_mode === 'LIVE' ? 'LIVE MODE' : 'TEST MODE'}
                </span>
                <label className="flex items-center gap-1.5 font-bold text-slate-800 cursor-pointer bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(platformForm.razorpay_enabled)}
                    onChange={(e) =>
                      setPlatformForm({ ...platformForm, razorpay_enabled: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#E50914]"
                  />
                  <span>{platformForm.razorpay_enabled ? 'Enabled' : 'Disabled'}</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 items-end">
              <div>
                <label className="text-slate-700 font-bold block mb-1.5">Environment Mode</label>
                <select
                  value={platformForm.razorpay_mode || 'TEST'}
                  onChange={(e) =>
                    setPlatformForm({ ...platformForm, razorpay_mode: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 font-extrabold outline-none cursor-pointer"
                >
                  <option value="TEST">TEST (Sandbox)</option>
                  <option value="LIVE">LIVE (Production)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1.5">Razorpay API Key ID</label>
                <input
                  type="text"
                  required={Boolean(platformForm.razorpay_enabled)}
                  value={platformForm.razorpay_key_id || ''}
                  onChange={(e) => {
                    const nextKey = e.target.value;
                    setPlatformForm({
                      ...platformForm,
                      razorpay_key_id: nextKey,
                      razorpay_mode: nextKey.trim().startsWith('rzp_live_')
                        ? 'LIVE'
                        : nextKey.trim().startsWith('rzp_test_')
                        ? 'TEST'
                        : platformForm.razorpay_mode
                    });
                  }}
                  placeholder="rzp_test_..."
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 font-mono font-bold outline-none"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1.5">Razorpay Key Secret</label>
                <div className="flex items-center bg-slate-50 border border-slate-300 focus-within:border-[#E50914] rounded-xl overflow-hidden">
                  <input
                    type={showRzpSecret ? 'text' : 'password'}
                    required={Boolean(platformForm.razorpay_enabled)}
                    value={platformForm.razorpay_key_secret || ''}
                    onChange={(e) =>
                      setPlatformForm({ ...platformForm, razorpay_key_secret: e.target.value })
                    }
                    placeholder="Enter Key Secret"
                    className="flex-1 min-w-0 bg-transparent p-3 text-slate-900 font-mono font-bold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRzpSecret(!showRzpSecret)}
                    className="px-3 text-slate-500 hover:text-slate-800 cursor-pointer"
                    title={showRzpSecret ? 'Hide Secret' : 'Show Secret'}
                  >
                    {showRzpSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="py-3 px-5 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Razorpay Keys</span>
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
          {/* Global Rules Form */}
          <form
            onSubmit={handlePlatformSubmit}
            className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 text-xs shadow-sm"
          >
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <ShieldCheck className="w-4 h-4 text-[#E50914]" />
              <h3 className="text-sm font-black text-slate-900 font-heading">
                Dynamic Billing & Expiry Rules
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-700 font-bold block mb-1.5">
                  Default Commission (%)
                </label>
                <input
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  required
                  value={platformForm.default_commission_percent}
                  onChange={(e) =>
                    setPlatformForm({
                      ...platformForm,
                      default_commission_percent: parseFloat(e.target.value) || 0
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 font-black outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  5% means ₹1,999 ≈ ₹40,000 limit
                </span>
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1.5">
                  Warning Alert at (%)
                </label>
                <input
                  type="number"
                  min="10"
                  max="99"
                  step="1"
                  required
                  value={platformForm.warning_threshold_percent}
                  onChange={(e) =>
                    setPlatformForm({
                      ...platformForm,
                      warning_threshold_percent: parseFloat(e.target.value) || 80
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 font-black outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Shows alert in Orders top bar
                </span>
              </div>
            </div>

            <div>
              <label className="text-slate-700 font-bold block mb-1.5">
                Orders Counted Toward Quota
              </label>
              <select
                value={platformForm.order_count_rule}
                onChange={(e) =>
                  setPlatformForm({ ...platformForm, order_count_rule: e.target.value })
                }
                className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 font-bold outline-none cursor-pointer"
              >
                <option value="PAID_NON_CANCELLED">
                  Paid Customer Orders (Excluding Cancelled/Rejected)
                </option>
                <option value="ALL_PLACED">All Placed Orders (Regardless of Status)</option>
                <option value="DELIVERED_ONLY">Delivered Orders Only</option>
              </select>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(platformForm.block_orders_on_expiry)}
                  onChange={(e) =>
                    setPlatformForm({
                      ...platformForm,
                      block_orders_on_expiry: e.target.checked
                    })
                  }
                  className="mt-0.5 rounded border-slate-300 text-[#E50914]"
                />
                <div>
                  <span className="font-extrabold text-slate-900 block">
                    Block customer QR orders when plan reaches 100% expiry
                  </span>
                  <span className="text-[10px] text-slate-500">
                    When disabled, orders continue with red warning banner in Live KDS Orders.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(platformForm.require_active_plan)}
                  onChange={(e) =>
                    setPlatformForm({
                      ...platformForm,
                      require_active_plan: e.target.checked
                    })
                  }
                  className="mt-0.5 rounded border-slate-300 text-[#E50914]"
                />
                <div>
                  <span className="font-extrabold text-slate-900 block">
                    Require active recharge plan before theatre can accept orders
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Blocks customer orders on theatres that have never recharged yet.
                  </span>
                </div>
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#E50914] hover:bg-red-700 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Platform Rules</span>
            </button>
          </form>

          {/* Dynamic Plans Builder */}
          <div className="xl:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 font-heading flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#E50914]" />
                  <span>Dynamic Recharge Plans ({rechargePlans.length})</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Add, edit, or delete recharge plans with auto-calculated % sales limits or manual limits
                </p>
              </div>
              <button
                type="button"
                onClick={openAddPlan}
                className="px-4 py-2.5 rounded-xl bg-[#E50914] hover:bg-red-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Plan</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {rechargePlans.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                    plan.is_active
                      ? 'bg-slate-50/70 border-slate-200'
                      : 'bg-slate-100/70 border-slate-200 opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-black text-slate-900 text-sm font-heading">
                            {plan.name}
                          </h4>
                          {plan.is_popular && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-red-50 text-[#E50914] border border-red-200">
                              POPULAR
                            </span>
                          )}
                          {!plan.is_active && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-slate-200 text-slate-600">
                              INACTIVE
                            </span>
                          )}
                        </div>
                        <p className="text-xl font-black text-slate-900 font-heading mt-1">
                          {formatINR(plan.price)}
                          <span className="text-xs font-bold text-slate-500 ml-1.5">
                            @ {plan.commission_percent}%
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditPlan(plan)}
                          className="p-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 cursor-pointer"
                          title="Edit Plan"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRechargePlan?.(plan.id)}
                          className="p-2 rounded-lg bg-white border border-slate-200 hover:border-red-300 text-slate-500 hover:text-[#E50914] cursor-pointer"
                          title="Delete Plan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 p-2.5 rounded-xl bg-white border border-slate-200 text-xs flex items-center justify-between">
                      <span className="text-slate-500 font-bold">Order Volume Limit:</span>
                      <span className="font-black text-emerald-700">
                        {formatINR(plan.order_limit_amount)}
                        <span className="text-[10px] text-slate-500 font-bold ml-1">
                          ({plan.is_manual_limit ? 'Manual' : 'Auto'})
                        </span>
                      </span>
                    </div>

                    {plan.description && (
                      <p className="text-[11px] text-slate-500 mt-2">{plan.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Theatre Profile & Tax Section (Theatre Admins always; Super Admin on Theatre Profile subTab) */}
      {(!isSuperAdmin || subTab === 'theatre') && (
        <div className="max-w-2xl space-y-4">
          {isSuperAdmin && theatres.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <Building2 className="w-4 h-4 text-[#E50914]" />
                <span>Editing Theatre Profile:</span>
              </div>
              <select
                value={targetTheatreId}
                onChange={(e) => onChangeTheatreFilter?.(e.target.value)}
                className="bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl px-3.5 py-2 text-xs font-extrabold text-slate-900 outline-none cursor-pointer"
              >
                {theatres.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name} ({t.location})
                  </option>
                ))}
              </select>
            </div>
          )}

          <form
            onSubmit={handleTheatreSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 text-xs shadow-sm"
          >
            {phoneError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#E50914] shrink-0" />
                <span>{phoneError}</span>
              </div>
            )}

            <div>
              <label className="text-slate-700 font-bold block mb-1.5">Theatre Name</label>
              <input
                type="text"
                required
                value={theatreInfo?.name || ''}
                onChange={(e) => setTheatreInfo({ ...theatreInfo, name: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 font-bold outline-none text-sm"
              />
            </div>

            <div>
              <label className="text-slate-700 font-bold block mb-1.5">Branding Tagline</label>
              <input
                type="text"
                value={theatreInfo?.tagline || ''}
                onChange={(e) => setTheatreInfo({ ...theatreInfo, tagline: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-slate-700 font-bold block mb-1.5">
                  Location / Address
                </label>
                <input
                  type="text"
                  value={theatreInfo?.location || ''}
                  onChange={(e) => setTheatreInfo({ ...theatreInfo, location: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1.5">
                  Support Phone (+91 India)
                </label>
                <div className="flex items-center bg-slate-50 border border-slate-300 focus-within:border-[#E50914] rounded-xl overflow-hidden">
                  <span className="px-3 py-3 bg-slate-100 border-r border-slate-300 text-slate-800 font-extrabold shrink-0">
                    🇮🇳 +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    value={phoneDigits}
                    onKeyDown={handleNumericKeyDown}
                    onChange={(e) => {
                      setPhoneError('');
                      setTheatreInfo({
                        ...theatreInfo,
                        phone: extractIndiaDigits(e.target.value)
                      });
                    }}
                    placeholder="10-digit number"
                    className="flex-1 min-w-0 bg-transparent px-3 py-3 text-slate-900 font-bold tracking-wider outline-none"
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  {phoneDigits.length}/10 digits (numbers only)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div>
                <label className="text-slate-700 font-bold block mb-1.5">GST Tax Rate (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={theatreInfo?.gst_rate ?? 0}
                  onChange={(e) =>
                    setTheatreInfo({ ...theatreInfo, gst_rate: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 outline-none font-bold"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1.5">
                  Seat Delivery Charge (₹)
                </label>
                <input
                  type="number"
                  step="1"
                  value={theatreInfo?.delivery_charge ?? 0}
                  onChange={(e) =>
                    setTheatreInfo({
                      ...theatreInfo,
                      delivery_charge: parseFloat(e.target.value) || 0
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-3 text-slate-900 outline-none font-bold"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-[#E50914] hover:bg-red-700 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm mt-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Theatre Profile</span>
            </button>
          </form>
        </div>
      )}

      {/* Add / Edit Dynamic Plan Modal */}
      {isPlanModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsPlanModalOpen(false)}
        >
          <form
            onSubmit={handlePlanSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 font-heading">
                {editingPlan ? 'Edit Dynamic Recharge Plan' : 'Create Dynamic Recharge Plan'}
              </h3>
              <button
                type="button"
                onClick={() => setIsPlanModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-slate-700 font-bold block mb-1">Plan Name</label>
              <input
                type="text"
                required
                value={planForm.name}
                onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                placeholder="e.g. Starter Plan, Growth Plan, Pro Pack"
                className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-bold outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-700 font-bold block mb-1">Recharge Price (₹)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={planForm.price}
                  onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
                  placeholder="1999"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-black outline-none"
                />
              </div>
              <div>
                <label className="text-slate-700 font-bold block mb-1">Percentage (%)</label>
                <input
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  required
                  value={planForm.commission_percent}
                  onChange={(e) =>
                    setPlanForm({ ...planForm, commission_percent: e.target.value })
                  }
                  placeholder="5"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 font-black outline-none"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-600">
                  Auto-Calculated Order Limit (x):
                </span>
                <span className="font-black text-emerald-700">
                  {formatINR(modalAutoLimit)}
                </span>
              </div>

              <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={planForm.is_manual_limit}
                  onChange={(e) =>
                    setPlanForm({
                      ...planForm,
                      is_manual_limit: e.target.checked,
                      order_limit_amount: e.target.checked
                        ? planForm.order_limit_amount || String(modalAutoLimit)
                        : String(modalAutoLimit)
                    })
                  }
                  className="rounded border-slate-300 text-[#E50914]"
                />
                <span>Manually enter exact Order Volume Limit (₹x)</span>
              </label>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  Order Volume Limit (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  readOnly={!planForm.is_manual_limit}
                  value={planForm.is_manual_limit ? planForm.order_limit_amount : modalAutoLimit}
                  onChange={(e) =>
                    setPlanForm({ ...planForm, order_limit_amount: e.target.value })
                  }
                  className={`w-full rounded-xl p-2.5 font-black text-sm outline-none border ${
                    planForm.is_manual_limit
                      ? 'bg-white border-amber-400 text-slate-900 focus:border-[#E50914]'
                      : 'bg-slate-100 border-slate-200 text-emerald-700 cursor-not-allowed'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="text-slate-700 font-bold block mb-1">Description</label>
              <input
                type="text"
                value={planForm.description}
                onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                placeholder="Short summary shown to theatre owners"
                className="w-full bg-slate-50 border border-slate-300 focus:border-[#E50914] rounded-xl p-2.5 text-slate-900 outline-none"
              />
            </div>

            <div className="flex items-center gap-5 pt-1">
              <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={planForm.is_popular}
                  onChange={(e) => setPlanForm({ ...planForm, is_popular: e.target.checked })}
                  className="rounded border-slate-300 text-[#E50914]"
                />
                <span>Mark Popular</span>
              </label>

              <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={planForm.is_active}
                  onChange={(e) => setPlanForm({ ...planForm, is_active: e.target.checked })}
                  className="rounded border-slate-300 text-[#E50914]"
                />
                <span>Active Plan</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#E50914] hover:bg-red-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{editingPlan ? 'Update Recharge Plan' : 'Create Recharge Plan'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
