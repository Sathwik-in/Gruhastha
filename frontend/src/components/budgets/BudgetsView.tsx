import React, { useState } from 'react';
import {
  Target,
  Plus,
  AlertTriangle,
  TrendingDown,
  Sparkles,
  Calendar,
  CheckCircle2,
  Trash2,
  Edit2,
  IndianRupee,
  ShieldAlert
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Budget } from '../../types';
import { useHousehold } from '../../context/HouseholdContext';
import { formatINR } from '../../utils/formatters';

interface BudgetsViewProps {
  budgets: Budget[];
  onSetBudget: (data: any) => Promise<void>;
  onDeleteBudget: (id: string) => Promise<void>;
}

const BUDGET_CATEGORIES = [
  'Overall',
  'Groceries & Essentials',
  'Domestic Staff & Services',
  'Society Maintenance',
  'Dining & Food Delivery',
  'Utilities & Bills',
  'Fuel & Commute',
  'Healthcare & Medical',
  'Savings & Investments',
  'Shopping & Lifestyle',
];

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  budgets,
  onSetBudget,
  onDeleteBudget,
}) => {
  const { household } = useHousehold();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    category: 'Groceries & Essentials',
    monthly_limit: '',
    alert_threshold_percent: 80,
  });

  const handleOpenAdd = (categoryName?: string, currentLimit?: number) => {
    setFormData({
      category: categoryName || 'Groceries & Essentials',
      monthly_limit: currentLimit ? String(currentLimit) : '',
      alert_threshold_percent: 80,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.category || !formData.monthly_limit) return;

    await onSetBudget({
      household_id: household?.id,
      category: formData.category,
      monthly_limit: parseFloat(formData.monthly_limit),
      alert_threshold_percent: formData.alert_threshold_percent,
    });
    setIsModalOpen(false);
  };

  const overallBudget = budgets.find(b => b.category === 'Overall');
  const categoryBudgets = budgets.filter(b => b.category !== 'Overall');

  // Days left in current month calculation
  const now = new Date();
  const totalDaysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = totalDaysInMonth - now.getDate() + 1;

  const totalBudgetCap = overallBudget
    ? overallBudget.monthly_limit
    : categoryBudgets.reduce((sum, b) => sum + b.monthly_limit, 0);

  const totalSpent = overallBudget
    ? overallBudget.spent_amount
    : categoryBudgets.reduce((sum, b) => sum + b.spent_amount, 0);

  const remainingBudget = Math.max(0, totalBudgetCap - totalSpent);
  const dailyAllowance = daysLeft > 0 ? remainingBudget / daysLeft : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Health Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card frosted padding="md">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Monthly Cap</span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
            {formatINR(totalBudgetCap)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Spent: {formatINR(totalSpent)} ({(totalSpent / (totalBudgetCap || 1) * 100).toFixed(0)}%)
          </p>
        </Card>

        <Card frosted padding="md">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Remaining Buffer</span>
          <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {formatINR(remainingBudget)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Safe to spend for remaining {daysLeft} days
          </p>
        </Card>

        <Card frosted padding="md">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recommended Daily Pace</span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
            {formatINR(dailyAllowance)}<span className="text-xs font-normal text-slate-400">/day</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            To stay comfortably within monthly targets
          </p>
        </Card>
      </div>

      {/* Action Header */}
      <Card frosted padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Household Budgets</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Target spending limits for Indian domestic categories
            </p>
          </div>
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => handleOpenAdd()}
          >
            Set Category Budget
          </Button>
        </div>
      </Card>

      {/* Overall Budget Card */}
      {overallBudget && (
        <Card frosted padding="lg" glow className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Overall Household Monthly Budget
                </h4>
                <Badge
                  variant={overallBudget.utilization_percent > 85 ? 'amber' : 'emerald'}
                  size="sm"
                >
                  {overallBudget.utilization_percent.toFixed(0)}% Utilized
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Combined spending limit across all categories for this residence
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="glass"
                icon={<Edit2 className="w-3.5 h-3.5" />}
                onClick={() => handleOpenAdd('Overall', overallBudget.monthly_limit)}
              >
                Edit Cap
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Progress
              value={overallBudget.utilization_percent}
              max={100}
              height="lg"
              colorScheme="dynamic"
            />
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium pt-1">
              <span>Spent: <b className="text-slate-900 dark:text-white">{formatINR(overallBudget.spent_amount)}</b></span>
              <span>Remaining: <b className="text-emerald-600 dark:text-emerald-400">{formatINR(Math.max(0, overallBudget.monthly_limit - overallBudget.spent_amount))}</b></span>
              <span>Limit: <b className="text-slate-900 dark:text-white">{formatINR(overallBudget.monthly_limit)}</b></span>
            </div>
          </div>
        </Card>
      )}

      {/* Category Budgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categoryBudgets.length === 0 && !overallBudget ? (
          <div className="col-span-full py-16 text-center">
            <div className="max-w-xs mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto border border-cyan-500/20 shadow-sm">
                <Target className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">No budgets configured</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set monthly limits for Groceries, Dining, Domestic Help, or an Overall limit to prevent overspending.
              </p>
              <Button size="sm" variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => handleOpenAdd()}>
                Set First Budget
              </Button>
            </div>
          </div>
        ) : (
          categoryBudgets.map(budget => {
          const isWarning = budget.utilization_percent >= budget.alert_threshold_percent;
          const isOver = budget.utilization_percent >= 100;

          return (
            <Card
              key={budget.id}
              frosted
              padding="md"
              className="space-y-4 hover:border-slate-300 dark:hover:border-white/20 transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {budget.category}
                  </h4>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Threshold: {budget.alert_threshold_percent}%
                  </span>
                </div>

                <Badge
                  variant={isOver ? 'rose' : isWarning ? 'amber' : 'emerald'}
                  size="sm"
                  dot={isWarning}
                >
                  {budget.utilization_percent.toFixed(0)}%
                </Badge>
              </div>

              <div className="space-y-1.5">
                <Progress
                  value={budget.utilization_percent}
                  max={100}
                  height="md"
                  colorScheme={isOver ? 'rose' : isWarning ? 'amber' : 'emerald'}
                />
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <span>Spent: {formatINR(budget.spent_amount)}</span>
                  <span>Limit: {formatINR(budget.monthly_limit)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/5">
                <button
                  onClick={() => onDeleteBudget(budget.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                  title="Remove budget"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                <Button
                  size="sm"
                  variant="glass"
                  className="text-xs py-1"
                  onClick={() => handleOpenAdd(budget.category, budget.monthly_limit)}
                >
                  Update Limit
                </Button>
              </div>
            </Card>
          );
        })
      )}
      </div>

      {/* Set Budget Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Set Category Monthly Budget"
        description="Define target monthly spending cap in INR"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Category"
            options={BUDGET_CATEGORIES.map(c => ({ value: c, label: c }))}
            value={formData.category}
            onChange={e => setFormData({ ...formData, category: e.target.value })}
          />

          <Input
            label="Monthly Limit in INR (₹)"
            type="number"
            placeholder="e.g. 25000"
            value={formData.monthly_limit}
            onChange={e => setFormData({ ...formData, monthly_limit: e.target.value })}
            icon={<IndianRupee className="w-4 h-4" />}
            required
          />

          <Input
            label="Alert Threshold Warning (%)"
            type="number"
            min="50"
            max="100"
            value={String(formData.alert_threshold_percent)}
            onChange={e => setFormData({ ...formData, alert_threshold_percent: parseInt(e.target.value) || 80 })}
            hint="You will receive a notification when spending exceeds this percentage."
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Budget
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
