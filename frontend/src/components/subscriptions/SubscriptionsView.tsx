import React, { useState } from 'react';
import {
  Repeat,
  Plus,
  Play,
  Pause,
  Calendar,
  Clock,
  Sparkles,
  Trash2,
  Tv,
  Music,
  Dumbbell,
  BookOpen,
  IndianRupee,
  CreditCard
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Subscription } from '../../types';
import { useHousehold } from '../../context/HouseholdContext';
import { formatINR, formatDate, formatRelativeDate } from '../../utils/formatters';

interface SubscriptionsViewProps {
  subscriptions: Subscription[];
  onAddSubscription: (data: any) => Promise<void>;
  onToggleStatus: (id: string) => Promise<void>;
  onDeleteSubscription: (id: string) => Promise<void>;
}

const SUBSCRIPTION_CATEGORIES = [
  'Entertainment & OTT',
  'Music & Podcasts',
  'Fitness & Health',
  'News & Reading',
  'Food & Delivery',
  'Software & Cloud',
  'Others',
];

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  subscriptions,
  onAddSubscription,
  onToggleStatus,
  onDeleteSubscription,
}) => {
  const { household } = useHousehold();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: 'Entertainment & OTT',
    cost: '',
    billing_cycle: 'monthly',
    renewal_date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    payment_method: 'UPI Autopay',
    notes: '',
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Entertainment & OTT': return <Tv className="w-5 h-5 text-rose-500" />;
      case 'Music & Podcasts': return <Music className="w-5 h-5 text-emerald-500" />;
      case 'Fitness & Health': return <Dumbbell className="w-5 h-5 text-amber-500" />;
      case 'News & Reading': return <BookOpen className="w-5 h-5 text-neutral-300" />;
      default: return <Repeat className="w-5 h-5 text-purple-500" />;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.cost || !formData.renewal_date) return;

    await onAddSubscription({
      household_id: household?.id,
      name: formData.name,
      category: formData.category,
      cost: parseFloat(formData.cost),
      billing_cycle: formData.billing_cycle,
      renewal_date: formData.renewal_date,
      payment_method: formData.payment_method,
      status: 'active',
      notes: formData.notes,
    });
    setIsModalOpen(false);
  };

  // Metrics
  const activeSubs = subscriptions.filter(s => s.status === 'active');
  const monthlyNormalized = activeSubs.reduce((sum, s) => {
    if (s.billing_cycle === 'monthly') return sum + s.cost;
    if (s.billing_cycle === 'quarterly') return sum + s.cost / 3;
    if (s.billing_cycle === 'annual') return sum + s.cost / 12;
    return sum;
  }, 0);
  const annualProjection = monthlyNormalized * 12;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Cost Breakdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card frosted padding="md">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Services</span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
            {activeSubs.length} <span className="text-sm font-normal text-slate-400">subscriptions</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {subscriptions.length - activeSubs.length} paused or inactive
          </p>
        </Card>

        <Card frosted padding="md">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Monthly Run-rate</span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
            {formatINR(monthlyNormalized)}<span className="text-xs font-normal text-slate-400">/mo</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Normalized monthly recurring cost
          </p>
        </Card>

        <Card frosted padding="md">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Annual Commitment</span>
          <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">
            {formatINR(annualProjection)}<span className="text-xs font-normal text-slate-400">/yr</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Total 12-month projected subscription spend
          </p>
        </Card>
      </div>

      {/* Action Header */}
      <Card frosted padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Recurring Subscriptions</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track OTT streaming, gym passes, and recurring household services
            </p>
          </div>
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsModalOpen(true)}
          >
            Add Subscription
          </Button>
        </div>
      </Card>

      {/* Subscriptions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {subscriptions.length === 0 ? (
          <div className="col-span-full py-16 text-center">
            <div className="max-w-xs mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto border border-purple-500/20 shadow-sm">
                <Repeat className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">No subscriptions yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add your Netflix, Amazon Prime, Spotify, gym pass, or milk subscription to track renewal dates and monthly commitments.
              </p>
              <Button size="sm" variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setIsModalOpen(true)}>
                Add First Subscription
              </Button>
            </div>
          </div>
        ) : (
          subscriptions.map(sub => (
          <Card
            key={sub.id}
            frosted
            padding="md"
            className={`space-y-4 hover:border-slate-300 dark:hover:border-white/20 transition-all ${
              sub.status === 'paused' ? 'opacity-60' : ''
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/60 dark:border-white/10">
                  {getCategoryIcon(sub.category)}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm line-clamp-1">
                    {sub.name}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {sub.category}
                  </p>
                </div>
              </div>

              <Badge variant={sub.status === 'active' ? 'emerald' : 'slate'} size="sm">
                {sub.status.toUpperCase()}
              </Badge>
            </div>

            <div className="flex items-baseline justify-between pt-1 border-t border-slate-100 dark:border-white/5">
              <div>
                <span className="text-[11px] text-slate-400 block">Next Renewal</span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {formatRelativeDate(sub.renewal_date)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-400 block">Cost / {sub.billing_cycle}</span>
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {formatINR(sub.cost)}
                </span>
              </div>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-slate-400" />
              <span>{sub.payment_method}</span>
            </div>

            {sub.notes && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 italic line-clamp-1">
                {sub.notes}
              </p>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/5">
              <button
                onClick={() => onDeleteSubscription(sub.id)}
                className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                title="Remove subscription"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <Button
                size="sm"
                variant={sub.status === 'active' ? 'outline' : 'glass'}
                icon={sub.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                onClick={() => onToggleStatus(sub.id)}
                className="text-xs py-1"
              >
                {sub.status === 'active' ? 'Pause' : 'Resume'}
              </Button>
            </div>
          </Card>
        ))
      )}
      </div>

      {/* Add Subscription Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Recurring Subscription"
        description="Track Netflix, Spotify, Cult.fit, Swiggy One, or Prime"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Service / Plan Name"
            placeholder="e.g. Netflix Premium 4K, Cult.fit Pass, Spotify Family"
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              options={SUBSCRIPTION_CATEGORIES.map(c => ({ value: c, label: c }))}
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value })}
            />
            <Select
              label="Billing Cycle"
              options={[
                { value: 'monthly', label: 'Monthly' },
                { value: 'quarterly', label: 'Quarterly' },
                { value: 'annual', label: 'Annual / Yearly' },
              ]}
              value={formData.billing_cycle}
              onChange={e => setFormData({ ...formData, billing_cycle: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Cost in INR (₹)"
              type="number"
              placeholder="e.g. 649"
              value={formData.cost}
              onChange={e => setFormData({ ...formData, cost: e.target.value })}
              icon={<IndianRupee className="w-4 h-4" />}
              required
            />
            <Input
              label="Next Renewal Date"
              type="date"
              value={formData.renewal_date}
              onChange={e => setFormData({ ...formData, renewal_date: e.target.value })}
              required
            />
          </div>

          <Select
            label="Payment Mandate / Method"
            options={[
              { value: 'UPI Autopay', label: 'UPI Autopay (GPay / PhonePe)' },
              { value: 'Credit Card', label: 'Credit Card Recurring' },
              { value: 'Net Banking', label: 'Net Banking Mandate' },
            ]}
            value={formData.payment_method}
            onChange={e => setFormData({ ...formData, payment_method: e.target.value })}
          />

          <Input
            label="Notes"
            placeholder="e.g. 4 screens, family plan members"
            value={formData.notes}
            onChange={e => setFormData({ ...formData, notes: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Subscription
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
