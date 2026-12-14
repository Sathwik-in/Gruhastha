import React, { useState } from 'react';
import {
  Plus,
  Search,
  Filter,
  Lock,
  Users,
  CreditCard,
  IndianRupee,
  Trash2,
  Edit2,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Sparkles,
  Receipt
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Tabs } from '../ui/Tabs';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Expense } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useHousehold } from '../../context/HouseholdContext';
import { formatINR, formatDate } from '../../utils/formatters';

interface ExpensesViewProps {
  expenses: Expense[];
  onAddExpense: (data: any) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onEditExpense: (id: string, data: any) => Promise<void>;
}

const INDIAN_EXPENSE_CATEGORIES = [
  'Groceries & Essentials',
  'Domestic Staff & Services',
  'Society Maintenance',
  'Dining & Food Delivery',
  'Utilities & Bills',
  'Fuel & Commute',
  'Healthcare & Medical',
  'Savings & Investments',
  'Education & Coaching',
  'Festivals & Gifts',
  'Shopping & Lifestyle',
  'Others',
];

const INDIAN_PAYMENT_METHODS = [
  'UPI (GPay / PhonePe / Paytm)',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Cash',
];

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  onAddExpense,
  onDeleteExpense,
  onEditExpense,
}) => {
  const { user } = useAuth();
  const { household } = useHousehold();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    category: 'Groceries & Essentials',
    type: 'expense',
    payment_method: 'UPI (GPay / PhonePe / Paytm)',
    is_shared: true,
    paid_by: user?.full_name || 'Self',
    notes: '',
  });

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setFormData({
      title: '',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      category: 'Groceries & Essentials',
      type: 'expense',
      payment_method: 'UPI (GPay / PhonePe / Paytm)',
      is_shared: true,
      paid_by: user?.full_name || 'Self',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (exp: Expense) => {
    setEditingExpense(exp);
    setFormData({
      title: exp.title,
      amount: String(exp.amount),
      date: exp.date,
      category: exp.category,
      type: exp.type,
      payment_method: exp.payment_method,
      is_shared: exp.is_shared,
      paid_by: exp.paid_by || user?.full_name || 'Self',
      notes: exp.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.amount) return;

    const payload = {
      household_id: household?.id,
      title: formData.title,
      amount: parseFloat(formData.amount),
      date: formData.date,
      category: formData.category,
      type: formData.type,
      payment_method: formData.payment_method,
      is_shared: formData.is_shared,
      paid_by: formData.paid_by,
      notes: formData.notes,
    };

    if (editingExpense) {
      await onEditExpense(editingExpense.id, payload);
    } else {
      await onAddExpense(payload);
    }
    setIsModalOpen(false);
  };

  // Filter Logic
  const filteredExpenses = expenses.filter(exp => {
    // Tab filter
    if (activeTab === 'expenses' && exp.type !== 'expense') return false;
    if (activeTab === 'income' && exp.type !== 'income') return false;
    if (activeTab === 'shared' && !exp.is_shared) return false;
    if (activeTab === 'personal' && exp.is_shared) return false;

    // Category filter
    if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;

    // Search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = exp.title.toLowerCase().includes(q);
      const matchCat = exp.category.toLowerCase().includes(q);
      const matchPayer = (exp.paid_by || '').toLowerCase().includes(q);
      if (!matchTitle && !matchCat && !matchPayer) return false;
    }
    return true;
  });

  // Calculate summary metrics
  const totalInflow = filteredExpenses
    .filter(e => e.type === 'income')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalOutflow = filteredExpenses
    .filter(e => e.type === 'expense')
    .reduce((sum, e) => sum + e.amount, 0);
  const netSavings = totalInflow - totalOutflow;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header and Quick Summary matching Dashboard Design Language */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        <div data-glass="" className="minimal-dark-card p-5 h-[142px] flex flex-col justify-between">
          <div className="flex items-center justify-between relative z-10">
            <div className="w-9 h-9 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-[0_0_14px_rgba(16,185,129,0.2)]">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="relative z-10">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-normal">Total Inflow</p>
            <h3 className="text-2xl sm:text-[26px] font-bold tracking-tight text-amber-700 dark:text-[#e3c790] mt-1">
              {formatINR(totalInflow)}
            </h3>
          </div>
        </div>

        <div data-glass="" className="minimal-dark-card p-5 h-[142px] flex flex-col justify-between">
          <div className="flex items-center justify-between relative z-10">
            <div className="w-9 h-9 rounded-full border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-[0_0_14px_rgba(244,63,94,0.2)]">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="relative z-10">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-normal">Total Outflow</p>
            <h3 className="text-2xl sm:text-[26px] font-bold tracking-tight text-rose-600 dark:text-[#f08c7e] mt-1">
              {formatINR(totalOutflow)}
            </h3>
          </div>
        </div>

        <div data-glass="" className="minimal-dark-card p-5 h-[142px] flex flex-col justify-between">
          <div className="flex items-center justify-between relative z-10">
            <div className="w-9 h-9 rounded-full border border-neutral-300 dark:border-white/20 bg-neutral-100 dark:bg-white/[0.06] text-neutral-900 dark:text-white flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="relative z-10">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-normal">Net Position</p>
            <h3 className="text-2xl sm:text-[26px] font-bold tracking-tight text-neutral-900 dark:text-white mt-1">
              {formatINR(netSavings)}
            </h3>
          </div>
        </div>
      </div>

      {/* Action Bar & Filters */}
      <Card frosted padding="md" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'all', label: 'All', count: expenses.length },
              { id: 'expenses', label: 'Expenses' },
              { id: 'income', label: 'Income' },
              { id: 'shared', label: 'Household Shared' },
              { id: 'personal', label: 'Personal (Private)' },
            ]}
          />

          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenAdd}
          >
            Log Transaction
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {/* Search Input */}
          <div className="relative sm:col-span-2">
            <Input
              placeholder="Search by title, notes, or payer..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              icon={<Search className="w-4 h-4" />}
            />
          </div>

          {/* Category Filter */}
          <Select
            options={[
              { value: 'all', label: 'All Categories' },
              ...INDIAN_EXPENSE_CATEGORIES.map(c => ({ value: c, label: c })),
            ]}
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
          />
        </div>
      </Card>

      {/* Ledger Table / List */}
      <Card frosted padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/40 dark:bg-white/[0.03] backdrop-blur-md border-b border-slate-200/60 dark:border-white/10 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">Transaction</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Paid By</th>
                <th className="py-3.5 px-4">Payment Method</th>
                <th className="py-3.5 px-4">Visibility</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="max-w-xs mx-auto space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-white/[0.08] text-white flex items-center justify-center mx-auto border border-white/10 shadow-sm">
                        <Receipt className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">No transactions yet</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Record your salary credit, grocery trip, or cook's salary to begin tracking.
                      </p>
                      <Button size="sm" variant="primary" icon={<Plus className="w-4 h-4" />} onClick={handleOpenAdd}>
                        Add First Transaction
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredExpenses.map(exp => (
                  <tr
                    key={exp.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3.5 px-4 sm:px-6">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {exp.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        <span>{formatDate(exp.date)}</span>
                        {exp.notes && <span>• {exp.notes}</span>}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <Badge variant="slate" size="sm">{exp.category}</Badge>
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium text-xs">
                      {exp.paid_by || 'Family'}
                    </td>

                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 text-xs">
                      {exp.payment_method}
                    </td>

                    <td className="py-3.5 px-4">
                      {exp.is_shared ? (
                        <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                          <Users className="w-3 h-3" /> Shared
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                          <Lock className="w-3 h-3" /> Private
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <span
                        className={`font-black text-sm ${
                          exp.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {exp.type === 'income' ? '+' : '-'}{formatINR(exp.amount)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(exp)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08]"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteExpense(exp.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add / Edit Transaction Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExpense ? 'Edit Transaction' : 'Log New Transaction'}
        description="Record household expenses, cook/maid salary, groceries, or income"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, type: 'expense' })}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                formData.type === 'expense'
                  ? 'bg-rose-500/10 border-rose-500 text-rose-600 dark:text-rose-400'
                  : 'border-slate-200 dark:border-white/10 text-slate-600'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, type: 'income' })}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                formData.type === 'income'
                  ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-200 dark:border-white/10 text-slate-600'
              }`}
            >
              Income
            </button>
          </div>

          <Input
            label="Transaction Title"
            placeholder="e.g. Nature's Basket Groceries, Cook Salary, Milk"
            value={formData.title}
            onChange={e => setFormData({ ...formData, title: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Amount in INR (₹)"
              type="number"
              step="any"
              placeholder="e.g. 4500"
              value={formData.amount}
              onChange={e => setFormData({ ...formData, amount: e.target.value })}
              icon={<IndianRupee className="w-4 h-4" />}
              required
            />
            <Input
              label="Date"
              type="date"
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              options={INDIAN_EXPENSE_CATEGORIES.map(c => ({ value: c, label: c }))}
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value })}
            />
            <Select
              label="Payment Method"
              options={INDIAN_PAYMENT_METHODS.map(p => ({ value: p, label: p }))}
              value={formData.payment_method}
              onChange={e => setFormData({ ...formData, payment_method: e.target.value })}
            />
          </div>

          <Input
            label="Paid By (Family Member)"
            placeholder="e.g. Sathya Kumar"
            value={formData.paid_by}
            onChange={e => setFormData({ ...formData, paid_by: e.target.value })}
          />

          {/* Privacy Toggle */}
          <div className="p-3 rounded-xl bg-slate-100/60 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                {formData.is_shared ? <Users className="w-3.5 h-3.5 text-neutral-400" /> : <Lock className="w-3.5 h-3.5 text-amber-500" />}
                {formData.is_shared ? 'Shared Household Expense' : 'Private Personal Record'}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {formData.is_shared
                  ? 'Visible to all household members for budget & split tracking.'
                  : 'Only you can see this transaction in your private ledger.'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={formData.is_shared}
              onChange={e => setFormData({ ...formData, is_shared: e.target.checked })}
              className="w-4 h-4 rounded text-black dark:text-white accent-black dark:accent-white focus:ring-white/20"
            />
          </div>

          <Input
            label="Notes / Receipt description"
            placeholder="e.g. 5kg Aashirvaad Atta, Cold pressed oil, Organic vegetables"
            value={formData.notes}
            onChange={e => setFormData({ ...formData, notes: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingExpense ? 'Save Changes' : 'Record Transaction'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
