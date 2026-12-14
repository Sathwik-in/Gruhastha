import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  SlidersHorizontal,
  X,
  Plus,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Expense } from '../../types';
import { formatINR, formatDate } from '../../utils/formatters';
import { Button } from '../ui/Button';

interface TransactionsViewProps {
  expenses: Expense[];
  onOpenAddExpense: () => void;
  onDeleteExpense?: (id: string) => Promise<void>;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PAGE_SIZE = 30;

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  expenses,
  onOpenAddExpense,
  onDeleteExpense,
}) => {
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [showTxFilters, setShowTxFilters] = useState(false);
  const [txMonthFilter, setTxMonthFilter] = useState('all');
  const [txPricePreset, setTxPricePreset] = useState<'all' | 'under1k' | '1k_10k' | 'above10k' | 'custom'>('all');
  const [txMinPrice, setTxMinPrice] = useState('');
  const [txMaxPrice, setTxMaxPrice] = useState('');
  const [txPaymentFilter, setTxPaymentFilter] = useState('all');
  const [txCategoryFilter, setTxCategoryFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [txSearch, txTypeFilter, txMonthFilter, txPricePreset, txMinPrice, txMaxPrice, txPaymentFilter, txCategoryFilter]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    expenses.forEach(exp => {
      if (exp.date && exp.date.length >= 7) months.add(exp.date.slice(0, 7));
    });
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [expenses]);

  const availablePaymentMethods = useMemo(() => {
    const methods = new Set<string>();
    expenses.forEach(exp => {
      if (exp.payment_method) methods.add(exp.payment_method);
    });
    return Array.from(methods).sort();
  }, [expenses]);

  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    expenses.forEach(exp => {
      if (exp.category) cats.add(exp.category);
    });
    return Array.from(cats).sort();
  }, [expenses]);

  const activeFilterCount =
    (txMonthFilter !== 'all' ? 1 : 0) +
    (txPricePreset !== 'all' ? 1 : 0) +
    (txPaymentFilter !== 'all' ? 1 : 0) +
    (txCategoryFilter !== 'all' ? 1 : 0);

  const resetTxFilters = () => {
    setTxMonthFilter('all');
    setTxPricePreset('all');
    setTxMinPrice('');
    setTxMaxPrice('');
    setTxPaymentFilter('all');
    setTxCategoryFilter('all');
  };

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    const minVal = txMinPrice !== '' ? parseFloat(txMinPrice) : null;
    const maxVal = txMaxPrice !== '' ? parseFloat(txMaxPrice) : null;

    return expenses.filter(exp => {
      if (txTypeFilter !== 'all' && exp.type !== txTypeFilter) return false;
      if (txMonthFilter !== 'all' && (!exp.date || !exp.date.startsWith(txMonthFilter))) return false;
      if (txPaymentFilter !== 'all' && exp.payment_method !== txPaymentFilter) return false;
      if (txCategoryFilter !== 'all' && exp.category !== txCategoryFilter) return false;

      if (txPricePreset === 'under1k' && exp.amount >= 1000) return false;
      if (txPricePreset === '1k_10k' && (exp.amount < 1000 || exp.amount > 10000)) return false;
      if (txPricePreset === 'above10k' && exp.amount <= 10000) return false;
      if (txPricePreset === 'custom') {
        if (minVal !== null && !Number.isNaN(minVal) && exp.amount < minVal) return false;
        if (maxVal !== null && !Number.isNaN(maxVal) && exp.amount > maxVal) return false;
      }

      if (!q) return true;
      return (
        exp.title.toLowerCase().includes(q) ||
        exp.category.toLowerCase().includes(q) ||
        (exp.payment_method || '').toLowerCase().includes(q)
      );
    });
  }, [expenses, txSearch, txTypeFilter, txMonthFilter, txPricePreset, txMinPrice, txMaxPrice, txPaymentFilter, txCategoryFilter]);

  const summary = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    filteredTransactions.forEach(exp => {
      if (exp.type === 'income') inflow += exp.amount;
      else outflow += exp.amount;
    });
    return { inflow, outflow, net: inflow - outflow };
  }, [filteredTransactions]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedTransactions = filteredTransactions.slice(startIdx, startIdx + PAGE_SIZE);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Summary Strip */}
      <section className="overview-metric-strip grid grid-cols-1 sm:grid-cols-3 border-y border-neutral-200 dark:border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-white/[0.08]">
        <div className="overview-metric-cell py-4 sm:pr-4">
          <span className="text-[11px] font-medium text-neutral-500 flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3 text-emerald-500" />
            Filtered Inflow
          </span>
          <p className="text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {formatINR(summary.inflow)}
          </p>
        </div>
        <div className="overview-metric-cell py-4 sm:px-4">
          <span className="text-[11px] font-medium text-neutral-500 flex items-center gap-1">
            <ArrowDownRight className="w-3 h-3 text-neutral-400" />
            Filtered Outflow
          </span>
          <p className="text-lg font-semibold tabular-nums text-neutral-950 dark:text-white mt-1">
            {formatINR(summary.outflow)}
          </p>
        </div>
        <div className="overview-metric-cell py-4 sm:pl-4">
          <span className="text-[11px] font-medium text-neutral-500">
            Net ({filteredTransactions.length} entries)
          </span>
          <p className="text-lg font-semibold tabular-nums text-neutral-950 dark:text-white mt-1">
            {summary.net >= 0 ? '+' : '-'}{formatINR(Math.abs(summary.net))}
          </p>
        </div>
      </section>

      {/* Toolbar: Search + Type + Filter Icon + Add Entry */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={txSearch}
                onChange={e => setTxSearch(e.target.value)}
                placeholder="Search title, category, method..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-full bg-white dark:bg-white/[0.05] border border-neutral-200 dark:border-white/[0.1] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-white/25 w-56 sm:w-64"
              />
            </div>

            <div className="inline-flex items-center rounded-full border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] p-0.5">
              {(['all', 'income', 'expense'] as const).map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTxTypeFilter(type)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    txTypeFilter === type
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  {type === 'all' ? 'All' : type === 'income' ? 'Inflow' : 'Outflow'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowTxFilters(prev => !prev)}
              aria-label="Filter transactions"
              className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                showTxFilters || activeFilterCount > 0
                  ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                  : 'bg-white dark:bg-white/[0.05] border-neutral-200 dark:border-white/[0.1] text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-white/25'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="ml-0.5 px-1.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          <Button size="sm" variant="primary" icon={<Plus className="w-3.5 h-3.5" />} onClick={onOpenAddExpense}>
            Add Entry
          </Button>
        </div>

        {showTxFilters && (
          <div className="p-4 rounded-2xl border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Month
                </label>
                <select
                  value={txMonthFilter}
                  onChange={e => setTxMonthFilter(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-neutral-50 dark:bg-black border border-neutral-200 dark:border-white/[0.1] text-neutral-950 dark:text-white focus:outline-none"
                >
                  <option value="all">All Months</option>
                  {availableMonths.map(ym => {
                    const [y, m] = ym.split('-');
                    const label = `${MONTH_NAMES[parseInt(m, 10) - 1] || m} ${y}`;
                    return (
                      <option key={ym} value={ym}>
                        {label}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Price Range
                </label>
                <select
                  value={txPricePreset}
                  onChange={e => setTxPricePreset(e.target.value as any)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-neutral-50 dark:bg-black border border-neutral-200 dark:border-white/[0.1] text-neutral-950 dark:text-white focus:outline-none"
                >
                  <option value="all">Any Amount</option>
                  <option value="under1k">Under ₹1,000</option>
                  <option value="1k_10k">₹1,000 – ₹10,000</option>
                  <option value="above10k">Above ₹10,000</option>
                  <option value="custom">Custom Range</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Payment Method
                </label>
                <select
                  value={txPaymentFilter}
                  onChange={e => setTxPaymentFilter(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-neutral-50 dark:bg-black border border-neutral-200 dark:border-white/[0.1] text-neutral-950 dark:text-white focus:outline-none"
                >
                  <option value="all">All Methods</option>
                  {availablePaymentMethods.map(m => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Category
                </label>
                <select
                  value={txCategoryFilter}
                  onChange={e => setTxCategoryFilter(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-neutral-50 dark:bg-black border border-neutral-200 dark:border-white/[0.1] text-neutral-950 dark:text-white focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  {availableCategories.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {txPricePreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <input
                  type="number"
                  min="0"
                  placeholder="Min ₹"
                  value={txMinPrice}
                  onChange={e => setTxMinPrice(e.target.value)}
                  className="w-32 px-3 py-1.5 text-xs rounded-xl bg-neutral-50 dark:bg-black border border-neutral-200 dark:border-white/[0.1] text-neutral-950 dark:text-white focus:outline-none"
                />
                <span className="text-xs text-neutral-400">to</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Max ₹"
                  value={txMaxPrice}
                  onChange={e => setTxMaxPrice(e.target.value)}
                  className="w-32 px-3 py-1.5 text-xs rounded-xl bg-neutral-50 dark:bg-black border border-neutral-200 dark:border-white/[0.1] text-neutral-950 dark:text-white focus:outline-none"
                />
              </div>
            )}

            {activeFilterCount > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetTxFilters}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
                >
                  <X className="w-3 h-3" /> Reset filters
                </button>
              </div>
            )}
          </div>
        )}

        {/* Transactions List */}
        <div className="divide-y divide-neutral-200 dark:divide-white/[0.08] border-t border-b border-neutral-200 dark:border-white/[0.08]">
          {filteredTransactions.length === 0 ? (
            <div className="py-14 text-center text-xs text-neutral-500">
              {expenses.length === 0 ? 'No transactions recorded yet.' : 'No transactions match your search or filter.'}
            </div>
          ) : (
            paginatedTransactions.map(exp => (
              <div key={exp.id} className="py-3.5 flex items-center justify-between gap-4 px-1 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-neutral-950 dark:text-white truncate">
                    {exp.title}
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {exp.category} · {exp.payment_method} · {formatDate(exp.date)}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-sm font-semibold tabular-nums ${
                      exp.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-neutral-950 dark:text-white'
                    }`}
                  >
                    {exp.type === 'income' ? '+' : '-'}{formatINR(exp.amount)}
                  </span>
                  {onDeleteExpense && (
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp.id)}
                      aria-label={`Delete ${exp.title}`}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination Controls (30 entries per page) */}
        {filteredTransactions.length > PAGE_SIZE && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <span className="text-xs text-neutral-500">
              Showing {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filteredTransactions.length)} of {filteredTransactions.length} entries
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] text-neutral-800 dark:text-neutral-200 disabled:opacity-40 disabled:pointer-events-none hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                .map((p, idx, arr) => (
                  <React.Fragment key={p}>
                    {idx > 0 && arr[idx - 1] !== p - 1 && (
                      <span className="px-1 text-xs text-neutral-400">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setCurrentPage(p)}
                      className={`w-8 h-8 rounded-full text-xs font-semibold transition-colors ${
                        p === safePage
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      {p}
                    </button>
                  </React.Fragment>
                ))}

              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] text-neutral-800 dark:text-neutral-200 disabled:opacity-40 disabled:pointer-events-none hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
