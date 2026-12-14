import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { AnalyticsOverview, Subscription } from '../../types';
import { formatINR } from '../../utils/formatters';

interface AnalyticsViewProps {
  analytics: AnalyticsOverview | null;
  subscriptions?: Subscription[];
}

const MUTED_PALETTE = [
  '#a855f7', // Violet
  '#6366f1', // Indigo
  '#38bdf8', // Sky Cyan
  '#2dd4bf', // Teal
  '#f59e0b', // Warm Gold
  '#f08c7e', // Coral
];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const formatMonth = (ym: string) => {
  const parts = ym.split('-');
  if (parts.length === 2) {
    const idx = parseInt(parts[1], 10) - 1;
    if (idx >= 0 && idx < 12) return MONTH_NAMES[idx];
  }
  return ym;
};

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ analytics, subscriptions = [] }) => {
  const [hoveredCat, setHoveredCat] = useState<{ name: string; amount: number; percentage: number } | null>(null);

  const metrics = analytics?.key_metrics;
  const mom = analytics?.month_over_month;
  const forecast = analytics?.forecast;
  const recurring = analytics?.recurring_analysis;
  const insights = analytics?.spending_insights || [];
  const categories = analytics?.category_breakdown || [];
  const trend = analytics?.cashflow_trend || [];
  const paymentMethods = analytics?.payment_method_breakdown || [];

  const activeSubs = subscriptions.filter(s => s.status === 'active');

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      {/* A. Cash Flow Analysis */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-widest text-neutral-500">
              Cash Flow Analysis
            </p>
            <h2 className="text-xl font-semibold tracking-tight text-neutral-950 dark:text-white mt-0.5">
              Income vs Expenses
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs text-neutral-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 rounded-full bg-gradient-to-r from-purple-500 via-sky-400 to-amber-400 inline-block" /> Income
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 rounded-full bg-[#f08c7e] inline-block" /> Expenses
            </span>
          </div>
        </div>

        {/* Inline Summary Strip */}
        <div className="overview-metric-strip grid grid-cols-2 lg:grid-cols-4 border-y border-neutral-200 dark:border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-white/[0.08]">
          <div className="overview-metric-cell py-3.5 sm:pr-5">
            <span className="text-[11px] text-neutral-500">Monthly Income</span>
            <p className="text-lg font-semibold tabular-nums text-neutral-950 dark:text-white mt-0.5">
              {formatINR(metrics?.current_month_income ?? 0)}
            </p>
            {mom?.income_change_percent !== null && mom?.income_change_percent !== undefined && (
              <span className="text-[11px] text-neutral-500">
                {mom.income_change_percent >= 0 ? '+' : ''}{mom.income_change_percent}% MoM
              </span>
            )}
          </div>
          <div className="overview-metric-cell py-3.5 sm:px-5">
            <span className="text-[11px] text-neutral-500">Monthly Expenses</span>
            <p className="text-lg font-semibold tabular-nums text-neutral-950 dark:text-white mt-0.5">
              {formatINR(metrics?.current_month_expense ?? 0)}
            </p>
            {mom?.expense_change_percent !== null && mom?.expense_change_percent !== undefined && (
              <span className="text-[11px] text-neutral-500">
                {mom.expense_change_percent >= 0 ? '+' : ''}{mom.expense_change_percent}% MoM
              </span>
            )}
          </div>
          <div className="py-3.5 sm:px-5">
            <span className="text-[11px] text-neutral-500">Net Monthly Savings</span>
            <p className="text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
              {formatINR(metrics?.net_savings ?? 0)}
            </p>
            <span className="text-[11px] text-neutral-500">
              {metrics?.savings_rate_percent ?? 0}% savings rate
            </span>
          </div>
          <div className="py-3.5 sm:pl-5">
            <span className="text-[11px] text-neutral-500">Daily Burn Rate</span>
            <p className="text-lg font-semibold tabular-nums text-neutral-950 dark:text-white mt-0.5">
              {formatINR(metrics?.daily_burn_rate ?? 0)}
            </p>
            <span className="text-[11px] text-neutral-500">per day this month</span>
          </div>
        </div>

        {/* 6-Month Iridescent Spline Chart (restored from .exe) */}
        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="analyticsIridescentSpline" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="28%" stopColor="#6366f1" />
                  <stop offset="58%" stopColor="#38bdf8" />
                  <stop offset="82%" stopColor="#2dd4bf" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
                <linearGradient id="analyticsSplineAreaGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="analyticsOutflowAreaGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f08c7e" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#f08c7e" stopOpacity={0.0} />
                </linearGradient>
                <filter id="analyticsSplineGlow" x="-20%" y="-20%" width="140%" height="140%">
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
                tickFormatter={formatMonth}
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
                      <p className="text-[11px] font-medium text-neutral-500">{formatMonth(String(label))}</p>
                      {payload.map((p, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-4">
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
                name="Income"
                stroke="url(#analyticsIridescentSpline)"
                strokeWidth={2.5}
                filter="url(#analyticsSplineGlow)"
                fillOpacity={1}
                fill="url(#analyticsSplineAreaGlow)"
              />
              <Area
                type="monotone"
                dataKey="expense"
                name="Expenses"
                stroke="#f08c7e"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#analyticsOutflowAreaGlow)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* B. Expense Analysis (Category Breakdown + Previous Month Comparison) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pt-2 border-t border-neutral-200 dark:border-white/[0.08]">
        <div className="lg:col-span-5 space-y-3 pt-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-widest text-neutral-500">
              Expense Analysis
            </p>
            <h3 className="text-base font-semibold text-neutral-950 dark:text-white mt-0.5">
              Category Distribution
            </h3>
          </div>

          <div className="h-52 relative flex items-center justify-center">
            {categories.length === 0 ? (
              <p className="text-xs text-neutral-500">No expense categories recorded yet.</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <defs>
                      <filter id="analyticsDonutGlow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#38bdf8" floodOpacity="0.3" />
                      </filter>
                    </defs>
                    <Pie
                      data={categories}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={4}
                      cornerRadius={5}
                      dataKey="amount"
                      stroke="none"
                      style={{ filter: 'url(#analyticsDonutGlow)' }}
                      onMouseEnter={(_, i) => setHoveredCat(categories[i])}
                      onMouseLeave={() => setHoveredCat(null)}
                    >
                      {categories.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={MUTED_PALETTE[idx % MUTED_PALETTE.length]}
                          fillOpacity={hoveredCat && hoveredCat.name !== entry.name ? 0.35 : 0.92}
                          className="cursor-pointer outline-none transition-opacity"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0].payload;
                        return (
                          <div className="px-3 py-2 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 shadow-lg text-xs">
                            <p className="font-medium text-neutral-950 dark:text-white">{item.name}</p>
                            <p className="font-semibold tabular-nums text-neutral-600 dark:text-neutral-300 mt-0.5">
                              {formatINR(item.amount)} ({item.percentage}%)
                            </p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
                  <span className="text-[10px] uppercase tracking-wider text-neutral-500 truncate max-w-[95px]">
                    {hoveredCat ? hoveredCat.name : 'Total'}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-neutral-950 dark:text-white mt-0.5">
                    {hoveredCat ? `${hoveredCat.percentage}%` : formatINR(metrics?.current_month_expense ?? 0)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3 pt-4">
          <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
            Highest Spending Categories & Comparison
          </h3>

          <div className="divide-y divide-neutral-200 dark:divide-white/[0.08] border-t border-b border-neutral-200 dark:border-white/[0.08]">
            {categories.map((cat, idx) => (
              <div key={cat.name} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: MUTED_PALETTE[idx % MUTED_PALETTE.length] }}
                  />
                  <span className="font-medium text-neutral-950 dark:text-white truncate">{cat.name}</span>
                  <span className="text-neutral-400">{cat.percentage}%</span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  {cat.mom_change_percent !== null && cat.mom_change_percent !== undefined && (
                    <span className={`text-[11px] ${cat.mom_change_percent > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {cat.mom_change_percent >= 0 ? '+' : ''}{cat.mom_change_percent}% vs prev
                    </span>
                  )}
                  <span className="font-semibold tabular-nums text-neutral-950 dark:text-white">
                    {formatINR(cat.amount)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {paymentMethods.length > 0 && (
            <div className="pt-2 flex flex-wrap gap-4 text-xs text-neutral-500">
              {paymentMethods.map(pm => (
                <span key={pm.name}>
                  {pm.name}: <strong className="text-neutral-950 dark:text-white tabular-nums">{formatINR(pm.amount)}</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* C. Financial Forecast + D. Recurring Expense Analysis */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 pt-4 border-t border-neutral-200 dark:border-white/[0.08]">
        {/* C. Financial Forecast */}
        <div className="space-y-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-widest text-neutral-500">
              Financial Forecast
            </p>
            <h3 className="text-base font-semibold text-neutral-950 dark:text-white mt-0.5">
              Projected Monthly Outlook
            </h3>
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-white/[0.08] border-t border-b border-neutral-200 dark:border-white/[0.08] text-sm">
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs text-neutral-500">Estimated Monthly Expenses</span>
              <span className="font-semibold tabular-nums text-neutral-950 dark:text-white">
                {formatINR(forecast?.estimated_monthly_expenses ?? 0)}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs text-neutral-500">Predicted Recurring Payments</span>
              <span className="font-semibold tabular-nums text-neutral-950 dark:text-white">
                {formatINR(forecast?.predicted_recurring_payments ?? 0)}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs text-neutral-500">Expected Monthly Savings</span>
              <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatINR(forecast?.expected_monthly_savings ?? 0)}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs text-neutral-500">Upcoming Financial Commitments</span>
              <span className="font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {formatINR(forecast?.upcoming_obligations_total ?? 0)}
              </span>
            </div>
          </div>
        </div>

        {/* D. Recurring Expense Analysis */}
        <div className="space-y-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-widest text-neutral-500">
              Recurring Expense Analysis
            </p>
            <h3 className="text-base font-semibold text-neutral-950 dark:text-white mt-0.5">
              Subscriptions & Household Mandates
            </h3>
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-white/[0.08] border-t border-b border-neutral-200 dark:border-white/[0.08] text-sm">
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs text-neutral-500">Active Subscriptions ({recurring?.active_subscriptions_count ?? activeSubs.length})</span>
              <span className="font-semibold tabular-nums text-neutral-950 dark:text-white">
                {formatINR(recurring?.monthly_subscriptions_total ?? 0)}/mo
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs text-neutral-500">Household Recurring Bills</span>
              <span className="font-semibold tabular-nums text-neutral-950 dark:text-white">
                {formatINR(recurring?.monthly_recurring_bills_total ?? 0)}/mo
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs text-neutral-500">Total Monthly Recurring Commitment</span>
              <span className="font-semibold tabular-nums text-neutral-950 dark:text-white">
                {formatINR(recurring?.total_monthly_recurring ?? 0)}/mo
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs text-neutral-500">Projected Annual Recurring Expenditure</span>
              <span className="font-semibold tabular-nums text-neutral-950 dark:text-white">
                {formatINR(recurring?.projected_annual_recurring ?? 0)}/yr
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* E. Spending Insights */}
      <section className="space-y-4 pt-4 border-t border-neutral-200 dark:border-white/[0.08]">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-neutral-500">
            Spending Insights
          </p>
          <h3 className="text-base font-semibold text-neutral-950 dark:text-white mt-0.5">
            Observations from your records
          </h3>
        </div>

        <div className="divide-y divide-neutral-200 dark:divide-white/[0.08] border-t border-b border-neutral-200 dark:border-white/[0.08]">
          {insights.length === 0 ? (
            <p className="py-8 text-xs text-neutral-500 text-center">
              No notable changes detected yet. Observations appear automatically as transactions and bills are recorded.
            </p>
          ) : (
            insights.map((item, idx) => (
              <div key={idx} className="py-3.5 flex items-start gap-3">
                {item.type === 'positive' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle className={`w-4 h-4 mt-0.5 shrink-0 ${item.type === 'amber' ? 'text-amber-500' : 'text-neutral-400'}`} />
                )}
                <div>
                  <p className="text-xs font-semibold text-neutral-950 dark:text-white">{item.title}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">{item.detail}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
