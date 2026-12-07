import React, { useState } from 'react';
import {
  IndianRupee, ShoppingBag, CheckCircle2, XCircle,
  Calendar, TrendingUp, Building2, RefreshCw, CreditCard
} from 'lucide-react';

const DONUT_COLORS = ['#E50914', '#F59E0B', '#059669', '#2563EB', '#7C3AED', '#0F172A'];

function formatCurrency(val) {
  const num = parseFloat(val || 0);
  if (Number.isNaN(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function SvgBarTrendChart({ data = [], metric = 'revenue' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-slate-400">
        No chart data available for this period.
      </div>
    );
  }

  const values = data.map((d) =>
    metric === 'revenue' ? parseFloat(d.revenue || 0) : parseInt(d.orders_count || 0, 10)
  );
  const maxVal = Math.max(1, ...values);

  const svgW = 760;
  const svgH = 260;
  const padL = 56;
  const padR = 20;
  const padT = 24;
  const padB = 40;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const slotW = chartW / data.length;
  const barW = Math.min(34, Math.max(12, slotW * 0.56));

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  const points = data.map((d, idx) => {
    const val = values[idx];
    const x = padL + idx * slotW + slotW / 2;
    const y = padT + chartH - (val / maxVal) * chartH;
    return { x, y, val, d };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className="space-y-3">
      {/* Selected / Hovered Summary Strip */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <span className="font-extrabold text-slate-700">
            Period: <strong className="text-slate-950">{activePoint.d.label}</strong>
          </span>
          <div className="flex items-center gap-4">
            <span className="font-bold text-slate-600">
              Orders: <strong className="text-slate-900">{activePoint.d.orders_count}</strong>
            </span>
            <span className="font-bold text-slate-600">
              Revenue:{' '}
              <strong className="text-[#E50914]">{formatCurrency(activePoint.d.revenue)}</strong>
            </span>
          </div>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full min-w-[540px] h-64 select-none"
          role="img"
          aria-label="Sales and orders trend chart"
        >
          <defs>
            <linearGradient id="seatbaeBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E50914" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-axis Labels */}
          {gridTicks.map((t) => {
            const y = padT + chartH - t * chartH;
            const tickVal = Math.round(maxVal * t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={t === 0 ? undefined : '4 4'}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="700"
                  fill="#64748B"
                >
                  {metric === 'revenue' ? `₹${tickVal}` : tickVal}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {points.map((p, idx) => {
            const barH = Math.max(p.val > 0 ? 4 : 0, (p.val / maxVal) * chartH);
            const barX = p.x - barW / 2;
            const barY = padT + chartH - barH;
            const isActive = hoveredIdx === idx;
            return (
              <g
                key={idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padL + idx * slotW}
                  y={padT}
                  width={slotW}
                  height={chartH}
                  fill="transparent"
                />
                <rect
                  x={barX}
                  y={barY}
                  width={barW}
                  height={barH}
                  rx="6"
                  fill="url(#seatbaeBarGrad)"
                  opacity={hoveredIdx === null || isActive ? 0.92 : 0.45}
                />
                <text
                  x={p.x}
                  y={svgH - 14}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isActive ? '800' : '600'}
                  fill={isActive ? '#0F172A' : '#64748B'}
                >
                  {p.d.label}
                </text>
              </g>
            );
          })}

          {/* Trend Line & Nodes */}
          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="#0F172A"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.65"
              points={polylinePoints}
            />
          )}
          {points.map((p, idx) => (
            <circle
              key={`dot-${idx}`}
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 5 : 3}
              fill={hoveredIdx === idx ? '#E50914' : '#FFFFFF'}
              stroke="#0F172A"
              strokeWidth="2"
              pointerEvents="none"
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

function SvgTheatreDonut({ theatreBreakdown = [], periodKey = 'total_revenue' }) {
  const items = theatreBreakdown.map((t, idx) => ({
    id: t.id,
    name: t.theatre_name,
    value: parseFloat(t[periodKey] || 0),
    color: DONUT_COLORS[idx % DONUT_COLORS.length]
  }));
  const total = items.reduce((s, i) => s + i.value, 0);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 shrink-0">
        <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="transparent"
            stroke="#F1F5F9"
            strokeWidth="22"
          />
          {total > 0 &&
            items.map((item) => {
              const pct = item.value / total;
              const dash = pct * circumference;
              const offset = -cumulativePct * circumference;
              cumulativePct += pct;
              if (dash <= 0) return null;
              return (
                <circle
                  key={item.id}
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="transparent"
                  stroke={item.color}
                  strokeWidth="22"
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Total
          </span>
          <span className="text-sm font-black text-slate-900 font-heading">
            {formatCurrency(total)}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {items.length === 0 ? (
          <p className="text-xs text-slate-400">No theatres found.</p>
        ) : (
          items.map((item) => {
            const share = total > 0 ? Math.round((item.value / total) * 100) : 0;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-100 last:border-b-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-bold text-slate-800 truncate">{item.name}</span>
                </div>
                <div className="shrink-0 text-right">
                  <span className="font-black text-slate-900">{formatCurrency(item.value)}</span>
                  <span className="text-[10px] text-slate-500 ml-1.5">({share}%)</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function AnalyticsTab({
  analytics,
  theatres = [],
  isSuperAdmin = false,
  activeTheatreId = 'ALL',
  onChangeTheatreFilter,
  onRefresh
}) {
  const [chartPeriod, setChartPeriod] = useState('daily'); // 'daily' | 'weekly' | 'monthly' | 'yearly'
  const [chartMetric, setChartMetric] = useState('revenue'); // 'revenue' | 'orders'
  const [theatrePeriod, setTheatrePeriod] = useState('all'); // 'today' | 'week' | 'month' | 'year' | 'all'

  const metrics = analytics.metrics || {};
  const theatreBreakdown = analytics.theatreBreakdown || [];
  const paymentBreakdown = analytics.paymentBreakdown || [];
  const seriesData = analytics.series?.[chartPeriod] || [];

  const periodCards = [
    {
      id: 'daily',
      label: 'Today (Day)',
      revenue: metrics.today_revenue || 0,
      orders: metrics.today_orders || 0,
      accent: 'text-[#E50914]',
      bg: 'bg-red-50 border-red-200'
    },
    {
      id: 'weekly',
      label: 'This Week',
      revenue: metrics.week_revenue || 0,
      orders: metrics.week_orders || 0,
      accent: 'text-amber-600',
      bg: 'bg-amber-50 border-amber-200'
    },
    {
      id: 'monthly',
      label: 'This Month',
      revenue: metrics.month_revenue || 0,
      orders: metrics.month_orders || 0,
      accent: 'text-emerald-700',
      bg: 'bg-emerald-50 border-emerald-200'
    },
    {
      id: 'yearly',
      label: 'This Year',
      revenue: metrics.year_revenue || 0,
      orders: metrics.year_orders || 0,
      accent: 'text-slate-900',
      bg: 'bg-slate-100 border-slate-200'
    }
  ];

  const theatreMetricKeys = {
    today: { rev: 'today_revenue', ord: 'today_orders', label: 'Today' },
    week: { rev: 'week_revenue', ord: 'week_orders', label: 'This Week' },
    month: { rev: 'month_revenue', ord: 'month_orders', label: 'This Month' },
    year: { rev: 'year_revenue', ord: 'year_orders', label: 'This Year' },
    all: { rev: 'total_revenue', ord: 'total_orders', label: 'All-Time' }
  }[theatrePeriod];

  const maxTheatreSales = Math.max(
    1,
    ...theatreBreakdown.map((t) => parseFloat(t[theatreMetricKeys.rev] || 0))
  );
  const maxItemSales = Math.max(
    1,
    ...(analytics.topItems || []).map((i) => parseFloat(i.total_sales || 0))
  );
  const maxScreenSales = Math.max(
    1,
    ...(analytics.screenBreakdown || []).map((s) => parseFloat(s.screen_sales || 0))
  );
  const totalPaymentRev = Math.max(
    1,
    paymentBreakdown.reduce((sum, p) => sum + parseFloat(p.revenue || 0), 0)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading">
            Sales & Concession Analytics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete Day, Week, Month & Year revenue tracking, theatre breakdown, and graphical reports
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
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>

      {/* Day / Week / Month / Year Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {periodCards.map((card) => {
          const isSelected = chartPeriod === card.id;
          return (
            <button
              type="button"
              key={card.id}
              onClick={() => setChartPeriod(card.id)}
              className={`text-left bg-white border rounded-2xl p-5 shadow-sm transition-all cursor-pointer flex items-start justify-between ${
                isSelected ? 'border-[#E50914] ring-2 ring-red-100' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <span className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>{card.label}</span>
                </span>
                <span className={`text-2xl font-black font-heading mt-1.5 block ${card.accent}`}>
                  {formatCurrency(card.revenue)}
                </span>
                <span className="text-[11px] text-slate-500 font-semibold mt-1 block">
                  {card.orders} {card.orders === 1 ? 'order' : 'orders'}
                </span>
              </div>
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${card.bg}`}>
                <IndianRupee className={`w-5 h-5 ${card.accent}`} />
              </div>
            </button>
          );
        })}
      </div>

      {/* All-Time Operational Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">All-Time Revenue</span>
          <strong className="text-sm font-black text-slate-900">
            {formatCurrency(metrics.total_revenue)}
          </strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Total Orders</span>
          <strong className="text-sm font-black text-slate-900">{metrics.total_orders || 0}</strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Delivered</span>
          </span>
          <strong className="text-sm font-black text-emerald-700">
            {metrics.delivered_orders || 0}
          </strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-[#E50914]" />
            <span>Rejected</span>
          </span>
          <strong className="text-sm font-black text-[#E50914]">
            {metrics.rejected_orders || 0}
          </strong>
        </div>
      </div>

      {/* Interactive Revenue & Orders Graphical Chart */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 font-heading flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#E50914]" />
              <span>Sales & Orders Graphical Trend</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Hover any bar to inspect exact revenue and order count
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Period Switcher */}
            <div className="flex p-1 bg-slate-100 border border-slate-200 rounded-xl">
              {[
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'yearly', label: 'Yearly' }
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setChartPeriod(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    chartPeriod === p.id
                      ? 'bg-[#E50914] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Metric Switcher */}
            <div className="flex p-1 bg-slate-100 border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => setChartMetric('revenue')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                  chartMetric === 'revenue'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Amount (₹)
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('orders')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                  chartMetric === 'orders'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Orders
              </button>
            </div>
          </div>
        </div>

        <SvgBarTrendChart data={seriesData} metric={chartMetric} />
      </div>

      {/* Theatre-Wise Graphical Breakdown & Complete Financial Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 font-heading flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#E50914]" />
              <span>Theatre-Wise Orders & Revenue Breakdown</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare order volume and total amount across theatres by Day, Week, Month, Year & All-Time
            </p>
          </div>

          <div className="flex p-1 bg-slate-100 border border-slate-200 rounded-xl shrink-0">
            {[
              { id: 'today', label: 'Day' },
              { id: 'week', label: 'Week' },
              { id: 'month', label: 'Month' },
              { id: 'year', label: 'Year' },
              { id: 'all', label: 'All' }
            ].map((tp) => (
              <button
                key={tp.id}
                type="button"
                onClick={() => setTheatrePeriod(tp.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                  theatrePeriod === tp.id
                    ? 'bg-[#E50914] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Graphical Row: Donut + Horizontal Bars */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-3">
              {theatreMetricKeys.label} Revenue Share
            </span>
            <SvgTheatreDonut
              theatreBreakdown={theatreBreakdown}
              periodKey={theatreMetricKeys.rev}
            />
          </div>

          <div className="lg:col-span-7 space-y-3">
            {theatreBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400">No theatre sales data yet.</p>
            ) : (
              theatreBreakdown.map((t, idx) => {
                const rev = parseFloat(t[theatreMetricKeys.rev] || 0);
                const ord = parseInt(t[theatreMetricKeys.ord] || 0, 10);
                const pct = Math.min(100, (rev / maxTheatreSales) * 100);
                return (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-extrabold text-slate-900">{t.theatre_name}</span>
                        {t.location && (
                          <span className="text-[11px] text-slate-500 ml-2">({t.location})</span>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-black text-[#E50914]">{formatCurrency(rev)}</span>
                        <span className="text-[11px] text-slate-500 ml-2">({ord} orders)</span>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length]
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Complete Day / Week / Month / Year Theatre Ledger Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-3.5">Theatre</th>
                <th className="p-3.5">Today (Day)</th>
                <th className="p-3.5">This Week</th>
                <th className="p-3.5">This Month</th>
                <th className="p-3.5">This Year</th>
                <th className="p-3.5">Delivered / Rejected</th>
                <th className="p-3.5 text-right">All-Time Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {theatreBreakdown.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <span className="font-extrabold text-slate-900 block">{t.theatre_name}</span>
                    <span className="text-[10px] text-slate-500">{t.location}</span>
                  </td>
                  <td className="p-3.5">
                    <strong className="text-slate-900 block">
                      {formatCurrency(t.today_revenue)}
                    </strong>
                    <span className="text-[10px] text-slate-500">{t.today_orders} orders</span>
                  </td>
                  <td className="p-3.5">
                    <strong className="text-slate-900 block">
                      {formatCurrency(t.week_revenue)}
                    </strong>
                    <span className="text-[10px] text-slate-500">{t.week_orders} orders</span>
                  </td>
                  <td className="p-3.5">
                    <strong className="text-slate-900 block">
                      {formatCurrency(t.month_revenue)}
                    </strong>
                    <span className="text-[10px] text-slate-500">{t.month_orders} orders</span>
                  </td>
                  <td className="p-3.5">
                    <strong className="text-slate-900 block">
                      {formatCurrency(t.year_revenue)}
                    </strong>
                    <span className="text-[10px] text-slate-500">{t.year_orders} orders</span>
                  </td>
                  <td className="p-3.5">
                    <span className="text-emerald-700 font-bold">{t.delivered_orders}</span>
                    <span className="text-slate-400 mx-1">/</span>
                    <span className="text-[#E50914] font-bold">{t.rejected_orders}</span>
                  </td>
                  <td className="p-3.5 text-right">
                    <strong className="text-[#E50914] font-black text-sm block">
                      {formatCurrency(t.total_revenue)}
                    </strong>
                    <span className="text-[10px] text-slate-500">{t.total_orders} orders</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom 3 Breakdowns: Top Items, Screens, Payment Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#E50914] font-heading">
            Top Selling Snacks
          </h3>
          <div className="space-y-3">
            {analytics.topItems?.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No sales recorded yet.</p>
            ) : (
              analytics.topItems?.map((it, idx) => {
                const pct = Math.min(100, (parseFloat(it.total_sales || 0) / maxItemSales) * 100);
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900 truncate">{it.item_name}</span>
                      <div className="text-right shrink-0">
                        <span className="text-[#E50914] font-black">
                          {formatCurrency(it.total_sales)}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1.5">
                          ({it.total_qty}u)
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#E50914] to-amber-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#E50914] font-heading">
            Screen-Wise Volume
          </h3>
          <div className="space-y-3">
            {analytics.screenBreakdown?.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No screen breakdown yet.</p>
            ) : (
              analytics.screenBreakdown?.map((sc, idx) => {
                const pct = Math.min(
                  100,
                  (parseFloat(sc.screen_sales || 0) / maxScreenSales) * 100
                );
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900">{sc.screen_name}</span>
                      <div className="text-right shrink-0">
                        <span className="text-emerald-700 font-black">
                          {formatCurrency(sc.screen_sales)}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1.5">
                          ({sc.orders_count})
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#E50914] font-heading flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Payment Methods</span>
          </h3>
          <div className="space-y-3">
            {paymentBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No payments recorded yet.</p>
            ) : (
              paymentBreakdown.map((pm, idx) => {
                const rev = parseFloat(pm.revenue || 0);
                const pct = Math.min(100, (rev / totalPaymentRev) * 100);
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900">{pm.payment_method}</span>
                      <div className="text-right shrink-0">
                        <span className="text-slate-900 font-black">{formatCurrency(rev)}</span>
                        <span className="text-[10px] text-slate-500 ml-1.5">
                          ({pm.orders_count})
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-slate-800"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
