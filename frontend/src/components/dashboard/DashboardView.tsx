import React from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Repeat,
  Clock
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { Expense, Bill, Subscription, AnalyticsOverview } from '../../types';
import { formatINR, formatDate, formatRelativeDate } from '../../utils/formatters';
import { NavSection } from '../layout/BottomNav';

interface DashboardViewProps {
  analytics: AnalyticsOverview | null;
  expenses: Expense[];
  bills: Bill[];
  subscriptions: Subscription[];
  householdName?: string;
  onOpenAddExpense: () => void;
  onOpenPayBill: (bill: Bill) => void;
  onNavigate: (section: NavSection) => void;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const formatMonthLabel = (ym: string) => {
  const parts = ym.split('-');
  if (parts.length === 2) {
    const idx = parseInt(parts[1], 10) - 1;
    if (idx >= 0 && idx < 12) return MONTH_NAMES[idx];
  }
  return ym;
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  analytics,
  expenses,
  bills,
  subscriptions,
  householdName,
  onOpenAddExpense: _onOpenAddExpense,
  onOpenPayBill,
  onNavigate,
}) => {
  const metrics = analytics?.key_metrics;
  const forecast = analytics?.forecast;
  const mom = analytics?.month_over_month;

  const inflow = metrics?.current_month_income ?? 0;
  const outflow = metrics?.current_month_expense ?? 0;
  const netSavings = metrics?.net_savings ?? (inflow - outflow);
  const savingsRate = metrics?.savings_rate_percent ?? 0;
  const outstandingBills = bills.filter(b => b.status !== 'paid');
  const outstandingTotal = outstandingBills.reduce((s, b) => s + b.amount, 0);
  const activeSubs = subscriptions.filter(s => s.status === 'active');
  const cashflowTrend = analytics?.cashflow_trend || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Editorial Financial Overview */}
      <section className="space-y-5">
        <div
          className={`overview-hero-card ${
            netSavings < 0 ? 'overview-hero-card-negative' : ''
          } flex flex-col sm:flex-row sm:items-end justify-between gap-4`}
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500 dark:text-[#92939C]">
              {householdName || 'Household'} Overview
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums text-neutral-950 dark:text-[#F3F3F4]">
                {formatINR(netSavings)}
              </h2>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  netSavings < 0
                    ? 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                    : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {savingsRate}% saved this month
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-[#92939C] mt-1.5">
              Net monthly savings after expenses
            </p>
          </div>
        </div>

        {/* Horizontal Metrics Strip */}
        <div className="overview-metric-strip grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-y border-neutral-200 dark:border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-white/[0.08]">
          <div className="overview-metric-cell py-4 sm:pr-5">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-[#92939C] flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <ArrowUpRight className="w-3 h-3 text-emerald-500" />
              </span>
              Monthly Inflow
            </span>
            <p className="text-xl font-semibold tabular-nums text-neutral-950 dark:text-white mt-2">
              {formatINR(inflow)}
            </p>
            {mom?.income_change_percent !== null && mom?.income_change_percent !== undefined && (
              <span className="text-[11px] text-neutral-500 mt-0.5 block">
                {mom.income_change_percent >= 0 ? '+' : ''}{mom.income_change_percent}% vs last mo
              </span>
            )}
          </div>

          <div className="overview-metric-cell py-4 sm:px-5">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-[#92939C] flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-rose-500/10 flex items-center justify-center">
                <ArrowDownRight className="w-3 h-3 text-rose-400" />
              </span>
              Monthly Outflow
            </span>
            <p className="text-xl font-semibold tabular-nums text-neutral-950 dark:text-white mt-2">
              {formatINR(outflow)}
            </p>
            {mom?.expense_change_percent !== null && mom?.expense_change_percent !== undefined && (
              <span className="text-[11px] text-neutral-500 mt-0.5 block">
                {mom.expense_change_percent >= 0 ? '+' : ''}{mom.expense_change_percent}% vs last mo
              </span>
            )}
          </div>

          <div className="overview-metric-cell py-4 sm:px-5">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-[#92939C] flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-amber-500/10 flex items-center justify-center">
                <Clock className="w-3 h-3 text-amber-500" />
              </span>
              Due Next 7 Days
            </span>
            <p className="text-xl font-semibold tabular-nums text-neutral-950 dark:text-white mt-2">
              {formatINR(forecast?.upcoming_7d_total ?? 0)}
            </p>
            <span className="text-[11px] text-neutral-500 mt-0.5 block">
              {forecast?.upcoming_7d_count ?? 0} bill payment(s)
            </span>
          </div>

          <div className="overview-metric-cell py-4 sm:px-5">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-[#92939C] flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-amber-500/15 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              </span>
              Outstanding Bills
            </span>
            <p className="text-xl font-semibold tabular-nums text-amber-600 dark:text-amber-400 mt-2">
              {formatINR(outstandingTotal)}
            </p>
            <span className="text-[11px] text-neutral-500 mt-0.5 block">
              {outstandingBills.length} pending
            </span>
          </div>

          <div className="overview-metric-cell py-4 sm:pl-5 col-span-2 sm:col-span-1">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-[#92939C] flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-white/[0.06] flex items-center justify-center">
                <Repeat className="w-3 h-3 text-neutral-400" />
              </span>
              Subscriptions
            </span>
            <p className="text-xl font-semibold tabular-nums text-neutral-950 dark:text-white mt-2">
              {activeSubs.length} active
            </p>
            <span className="text-[11px] text-neutral-500 mt-0.5 block">
              {formatINR(analytics?.recurring_analysis?.monthly_subscriptions_total ?? 0)}/mo
            </span>
          </div>
        </div>
      </section>

      {/* 2. Upcoming Bill Payments + Cash Flow Analysis */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left: Upcoming Bill Payments */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold tracking-tight text-neutral-950 dark:text-white">
              Upcoming Bill Payments
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('bills')}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              <span>All bills</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-white/[0.08] border-t border-b border-neutral-200 dark:border-white/[0.08]">
            {outstandingBills.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-500">
                No pending bills at the moment.
              </div>
            ) : (
              outstandingBills.slice(0, 5).map(bill => (
                <div
                  key={bill.id}
                  className="py-3 flex items-center justify-between gap-4 px-1 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-neutral-950 dark:text-white truncate">
                        {bill.biller_name}
                      </p>
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                          bill.status === 'overdue'
                            ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                            : bill.status === 'autopay'
                            ? 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-300'
                            : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {bill.status === 'overdue' ? 'Overdue' : bill.status === 'autopay' ? 'Autopay' : 'Due'}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {bill.category} · {formatRelativeDate(bill.due_date)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-semibold tabular-nums text-neutral-950 dark:text-white">
                      {formatINR(bill.amount)}
                    </span>
                    <button
                      type="button"
                      data-glass=""
                      onClick={() => onOpenPayBill(bill)}
                      className="px-3.5 py-1 rounded-full bg-black hover:bg-neutral-800 text-white border border-black dark:bg-white/[0.08] dark:hover:bg-white/[0.14] dark:text-white dark:border-white/15 text-[11px] font-semibold transition-all active:scale-95"
                    >
                      Pay
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Cash Flow Analysis */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-neutral-950 dark:text-white">
                Cash Flow Analysis
              </h3>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-neutral-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded-full bg-gradient-to-r from-purple-500 via-sky-400 to-amber-400 inline-block" />
                Inflow
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded-full bg-[#f08c7e] inline-block" />
                Outflow
              </span>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="inline-flex items-center gap-0.5 font-medium text-neutral-500 hover:text-neutral-950 dark:hover:text-white transition-colors"
              >
                <span>Details</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="h-[230px] w-full pt-2">
            {cashflowTrend.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-neutral-500 border-y border-neutral-200 dark:border-white/[0.08]">
                Record transactions to view your cash flow trend.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashflowTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashIridescentSpline" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#a855f7" />
                      <stop offset="28%" stopColor="#6366f1" />
                      <stop offset="58%" stopColor="#38bdf8" />
                      <stop offset="82%" stopColor="#2dd4bf" />
                      <stop offset="100%" stopColor="#f59e0b" />
                    </linearGradient>
                    <linearGradient id="dashSplineAreaGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="dashOutflowAreaGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f08c7e" stopOpacity={0.14} />
                      <stop offset="100%" stopColor="#f08c7e" stopOpacity={0.0} />
                    </linearGradient>
                    <filter id="dashSplineGlow" x="-20%" y="-20%" width="140%" height="140%">
                      <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#38bdf8" floodOpacity="0.4" />
                    </filter>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    stroke="#737373"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatMonthLabel}
                  />
                  <YAxis
                    stroke="#737373"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="px-3 py-2 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 shadow-lg text-xs space-y-1">
                          <p className="text-[11px] font-medium text-neutral-500">{formatMonthLabel(String(label))}</p>
                          {payload.map((p, i) => (
                            <div key={i} className="flex items-center justify-between gap-4">
                              <span className="text-neutral-500">{p.name}</span>
                              <span className="font-semibold tabular-nums text-neutral-950 dark:text-white">
                                {formatINR(Number(p.value))}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    name="Inflow"
                    stroke="url(#dashIridescentSpline)"
                    strokeWidth={2.5}
                    filter="url(#dashSplineGlow)"
                    fillOpacity={1}
                    fill="url(#dashSplineAreaGlow)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Outflow"
                    stroke="#f08c7e"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#dashOutflowAreaGlow)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
