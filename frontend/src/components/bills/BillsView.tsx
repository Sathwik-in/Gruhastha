import React, { useState, useEffect } from 'react';
import {
  Plus,
  Check,
  Trash2,
  Mail,
  RefreshCw,
  Edit3,
  X,
  Paperclip,
  RotateCcw
} from 'lucide-react';
import { Bill, DetectedEmailBill } from '../../types';
import { formatINR, formatDate, formatRelativeDate } from '../../utils/formatters';
import { useHousehold } from '../../context/HouseholdContext';
import { api } from '../../services/api';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';

interface BillsViewProps {
  bills: Bill[];
  onAddBill: (data: any) => Promise<void>;
  onUpdateBill?: (id: string, data: any) => Promise<void>;
  onPayBill: (id: string, payload: any) => Promise<void>;
  onDeleteBill: (id: string) => Promise<void>;
  onReloadAll?: () => Promise<void>;
  initialBillId?: string | null;
  onClearInitialBill?: () => void;
}

const BILL_CATEGORIES = [
  'Electricity',
  'Water',
  'Internet / Wi-Fi',
  'Gas / LPG',
  'EMI / Loan',
  'Insurance',
  'Society Maintenance',
  'Mobile / DTH',
  'Other',
];

export const BillsView: React.FC<BillsViewProps> = ({
  bills,
  onAddBill,
  onUpdateBill,
  onPayBill,
  onDeleteBill,
  onReloadAll,
  initialBillId,
  onClearInitialBill,
}) => {
  const { household } = useHousehold();
  const [activeTab, setActiveTab] = useState<'all' | 'due' | 'paid' | 'autopay' | 'gmail'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [detailBill, setDetailBill] = useState<Bill | null>(null);
  const [isEditingDetail, setIsEditingDetail] = useState(false);
  const [editBillForm, setEditBillForm] = useState<any>(null);

  const [selectedBillForPay, setSelectedBillForPay] = useState<Bill | null>(null);

  // Gmail Detected Bills state
  const [detectedBills, setDetectedBills] = useState<DetectedEmailBill[]>([]);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [syncingGmail, setSyncingGmail] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<DetectedEmailBill | null>(null);

  useEffect(() => {
    if (!initialBillId) return;
    const target = bills.find(b => b.id === initialBillId);
    if (target) {
      setDetailBill(target);
      setIsEditingDetail(false);
      onClearInitialBill?.();
    }
  }, [initialBillId, bills, onClearInitialBill]);
  const [reviewForm, setReviewForm] = useState({
    provider_name: '',
    amount: '',
    due_date: '',
    transaction_ref: '',
    category: 'Utilities & Bills',
    record_type: 'bill' as 'bill' | 'expense',
    autopay_enabled: false,
    notes: '',
  });

  const [formData, setFormData] = useState({
    title: '',
    biller_name: '',
    category: 'Electricity',
    account_number: '',
    amount: '',
    due_date: new Date().toISOString().split('T')[0],
    frequency: 'monthly',
    autopay_enabled: false,
    notes: '',
  });

  const [payData, setPayData] = useState({
    payment_method: 'UPI',
    payment_date: new Date().toISOString().split('T')[0],
    record_expense: true,
    notes: 'Paid via UPI',
  });

  const loadGmailState = async () => {
    try {
      const [status, list] = await Promise.all([
        api.getGmailStatus(),
        api.getDetectedBills('pending'),
      ]);
      setGmailConnected(status.is_connected);
      setDetectedBills(list);
    } catch {
      // ignore if unconfigured
    }
  };

  useEffect(() => {
    loadGmailState();
  }, []);

  const handleSyncGmail = async () => {
    try {
      setSyncingGmail(true);
      await api.syncGmail();
      await loadGmailState();
    } catch (err) {
      console.error(err);
    } finally {
      setSyncingGmail(false);
    }
  };

  const handleOpenReview = (item: DetectedEmailBill) => {
    setReviewTarget(item);
    setReviewForm({
      provider_name: item.provider_name || '',
      amount: item.amount != null ? String(item.amount) : '',
      due_date: item.due_date || new Date().toISOString().split('T')[0],
      transaction_ref: item.transaction_ref || '',
      category: item.category || 'Utilities & Bills',
      record_type: item.record_type === 'payment_confirmation' ? 'expense' : 'bill',
      autopay_enabled: false,
      notes: `From email: ${item.subject}`,
    });
  };

  const handleApproveDetected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget || !reviewForm.amount) return;
    await api.approveDetectedBill(reviewTarget.id, {
      provider_name: reviewForm.provider_name,
      amount: parseFloat(reviewForm.amount),
      due_date: reviewForm.due_date,
      payment_date: reviewForm.due_date,
      transaction_ref: reviewForm.transaction_ref || undefined,
      category: reviewForm.category,
      record_type: reviewForm.record_type,
      autopay_enabled: reviewForm.autopay_enabled,
      notes: reviewForm.notes,
    });
    setReviewTarget(null);
    await loadGmailState();
    if (onReloadAll) await onReloadAll();
  };

  const handleIgnoreDetected = async (id: string) => {
    await api.ignoreDetectedBill(id);
    await loadGmailState();
  };

  const handleOpenPay = (bill: Bill) => {
    setSelectedBillForPay(bill);
    setPayData({
      payment_method: 'UPI',
      payment_date: new Date().toISOString().split('T')[0],
      record_expense: true,
      notes: `Paid ${bill.biller_name}`,
    });
    setIsPayModalOpen(true);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBillForPay) return;
    await onPayBill(selectedBillForPay.id, payData);
    setIsPayModalOpen(false);
    setSelectedBillForPay(null);
    if (detailBill?.id === selectedBillForPay.id) setDetailBill(null);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.amount || !formData.due_date) return;
    await onAddBill({
      household_id: household?.id,
      title: formData.title,
      biller_name: formData.biller_name || formData.title,
      category: formData.category,
      account_number: formData.account_number,
      amount: parseFloat(formData.amount),
      due_date: formData.due_date,
      frequency: formData.frequency,
      autopay_enabled: formData.autopay_enabled,
      status: formData.autopay_enabled ? 'autopay' : 'due',
      notes: formData.notes,
    });
    setIsAddModalOpen(false);
    setFormData({
      title: '',
      biller_name: '',
      category: 'Electricity',
      account_number: '',
      amount: '',
      due_date: new Date().toISOString().split('T')[0],
      frequency: 'monthly',
      autopay_enabled: false,
      notes: '',
    });
  };

  const handleStartEdit = (bill: Bill) => {
    setIsEditingDetail(true);
    setEditBillForm({
      title: bill.title,
      biller_name: bill.biller_name,
      category: bill.category,
      account_number: bill.account_number || '',
      amount: String(bill.amount),
      due_date: bill.due_date,
      frequency: bill.frequency,
      autopay_enabled: bill.autopay_enabled,
      notes: bill.notes || '',
    });
  };

  const handleSaveDetailEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailBill || !onUpdateBill || !editBillForm) return;
    await onUpdateBill(detailBill.id, {
      ...editBillForm,
      amount: parseFloat(editBillForm.amount),
      status: editBillForm.autopay_enabled && detailBill.status !== 'paid' ? 'autopay' : detailBill.status,
    });
    setIsEditingDetail(false);
    setDetailBill(null);
  };

  const filteredBills = bills.filter(b => {
    if (activeTab === 'due') return b.status === 'due' || b.status === 'overdue';
    if (activeTab === 'paid') return b.status === 'paid';
    if (activeTab === 'autopay') return b.autopay_enabled || b.status === 'autopay';
    return true;
  });

  const dueBills = bills.filter(b => b.status === 'due' || b.status === 'overdue');
  const dueTotal = dueBills.reduce((s, b) => s + b.amount, 0);
  const autopayCount = bills.filter(b => b.autopay_enabled || b.status === 'autopay').length;
  const paidCount = bills.filter(b => b.status === 'paid').length;

  const statusBadge = (status: Bill['status']) => {
    const styles: Record<string, string> = {
      paid: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
      due: 'text-amber-700 dark:text-amber-400 bg-amber-500/10',
      overdue: 'text-red-600 dark:text-red-400 bg-red-500/10',
      autopay: 'text-neutral-700 dark:text-neutral-300 bg-neutral-200/70 dark:bg-white/10',
    };
    const labels: Record<string, string> = {
      paid: 'Paid',
      due: 'Due',
      overdue: 'Overdue',
      autopay: 'Autopay',
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${styles[status] || styles.due}`}>
        {labels[status] || status}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. Minimal Horizontal Summary */}
      <section className="overview-metric-strip grid grid-cols-3 border-y border-neutral-200 dark:border-white/[0.08] divide-x divide-neutral-200 dark:divide-white/[0.08]">
        <div className="overview-metric-cell py-4 pr-4">
          <span className="text-[11px] font-medium text-neutral-500">Pending Dues</span>
          <p className="text-xl sm:text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {formatINR(dueTotal)}
          </p>
          <span className="text-[11px] text-neutral-500">{dueBills.length} awaiting payment</span>
        </div>

        <div className="overview-metric-cell py-4 px-4 sm:px-6">
          <span className="text-[11px] font-medium text-neutral-500">Autopay Mandates</span>
          <p className="text-xl sm:text-2xl font-semibold tabular-nums text-neutral-950 dark:text-white mt-1">
            {autopayCount}
          </p>
          <span className="text-[11px] text-neutral-500">Automated mandates</span>
        </div>

        <div className="overview-metric-cell py-4 pl-4 sm:pl-6">
          <span className="text-[11px] font-medium text-neutral-500">Paid & Cleared</span>
          <p className="text-xl sm:text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {paidCount}
          </p>
          <span className="text-[11px] text-neutral-500">Settled records</span>
        </div>
      </section>

      {/* 2. Filter Bar & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Bills', count: bills.length },
            { id: 'due', label: 'Due & Pending', count: dueBills.length },
            { id: 'paid', label: 'Paid & Cleared', count: paidCount },
            { id: 'autopay', label: 'Autopay', count: autopayCount },
            { id: 'gmail', label: 'Gmail Detected', count: detectedBills.length },
          ].map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-500 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-200/50 dark:hover:bg-white/[0.06]'
                }`}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className={`ml-1.5 text-[10px] ${active ? 'opacity-75' : 'text-neutral-400'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeTab === 'gmail' && gmailConnected && (
            <button
              type="button"
              onClick={handleSyncGmail}
              disabled={syncingGmail}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-neutral-200 dark:border-white/10 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingGmail ? 'animate-spin' : ''}`} />
              <span>{syncingGmail ? 'Syncing...' : 'Sync Gmail'}</span>
            </button>
          )}
          <button
            type="button"
            data-glass=""
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/80 dark:bg-white/[0.08] text-neutral-950 dark:text-white border border-neutral-300/80 dark:border-white/15 text-xs font-semibold transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Bill</span>
          </button>
        </div>
      </div>

      {/* 3A. Gmail Detected Review Inbox */}
      {activeTab === 'gmail' ? (
        <div className="border-t border-b border-neutral-200 dark:border-white/[0.08] divide-y divide-neutral-200 dark:divide-white/[0.08]">
          {!gmailConnected ? (
            <div className="py-12 text-center space-y-2">
              <Mail className="w-6 h-6 text-neutral-400 mx-auto" />
              <p className="text-sm font-medium text-neutral-950 dark:text-white">Gmail is not connected</p>
              <p className="text-xs text-neutral-500 max-w-md mx-auto">
                Connect your Gmail account in Settings → Integrations to automatically detect utility bills, EMIs, insurance notices, and receipts.
              </p>
            </div>
          ) : detectedBills.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-neutral-950 dark:text-white">No pending emails to review</p>
              <p className="text-xs text-neutral-500">
                Click Sync Gmail to scan for recent bills, invoices, or payment confirmations.
              </p>
            </div>
          ) : (
            detectedBills.map(item => (
              <div key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-neutral-950 dark:text-white">{item.provider_name}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-white/[0.06] text-neutral-600 dark:text-neutral-300">
                      {item.category}
                    </span>
                    {item.attachment_name && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
                        <Paperclip className="w-3 h-3" /> {item.attachment_name}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 truncate">{item.subject}</p>
                  <p className="text-[11px] text-neutral-500">
                    {item.due_date ? `Due ${formatDate(item.due_date)}` : 'Date not detected'}
                    {item.transaction_ref ? ` · Ref ${item.transaction_ref}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-semibold tabular-nums text-neutral-950 dark:text-white">
                    {item.amount != null ? formatINR(item.amount) : '—'}
                  </span>
                  <button
                    type="button"
                    data-glass=""
                    onClick={() => handleOpenReview(item)}
                    className="px-3 py-1 rounded-full bg-white/80 dark:bg-white/[0.08] text-neutral-950 dark:text-white border border-neutral-300/80 dark:border-white/15 text-xs font-semibold transition-all"
                  >
                    Review & Add
                  </button>
                  <button
                    type="button"
                    onClick={() => handleIgnoreDetected(item.id)}
                    className="px-2.5 py-1 rounded-full text-xs text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
                  >
                    Ignore
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* 3B. Structured Bills Table */
        <div className="overflow-x-auto rounded-2xl border-t border-b border-neutral-200 dark:border-0">
          {filteredBills.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <p className="text-sm font-medium text-neutral-950 dark:text-white">No bills found</p>
              <p className="text-xs text-neutral-500">
                Add electricity, water, broadband, LPG, EMI, or insurance bills to track them here.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                  <th className="py-3 pr-4">Provider</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Category</th>
                  <th className="py-3 px-4 hidden md:table-cell">Reference</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/70 dark:divide-white/[0.06] text-sm">
                {filteredBills.map(bill => (
                  <tr
                    key={bill.id}
                    onClick={() => {
                      setDetailBill(bill);
                      setIsEditingDetail(false);
                    }}
                    className="hover:bg-neutral-100/60 dark:hover:bg-white/[0.02] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-neutral-950 dark:text-white">{bill.biller_name}</p>
                      <p className="text-xs text-neutral-500 sm:hidden">{bill.category}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-500 hidden sm:table-cell">
                      {bill.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-neutral-500 hidden md:table-cell">
                      {bill.account_number || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                      {formatRelativeDate(bill.due_date)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {statusBadge(bill.status)}
                        {bill.autopay_enabled && bill.status !== 'autopay' && (
                          <span className="text-[10px] text-neutral-400">Auto</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-neutral-950 dark:text-white whitespace-nowrap">
                      {formatINR(bill.amount)}
                    </td>
                    <td className="py-3.5 pl-4 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                      {bill.status !== 'paid' ? (
                        <button
                          type="button"
                          data-glass=""
                          onClick={() => handleOpenPay(bill)}
                          className="px-3.5 py-1 rounded-full bg-black hover:bg-neutral-800 text-white border border-black dark:bg-white/[0.08] dark:hover:bg-white/[0.14] dark:text-white dark:border-white/15 text-[11px] font-semibold transition-all active:scale-95"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <span className="text-[11px] text-neutral-400">
                          {formatDate(bill.last_paid_date)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Detailed Bill Drawer / Modal */}
      {detailBill && (
        <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-white/10 p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-neutral-200 dark:border-white/[0.08] pb-4">
              <div>
                <h3 className="text-base font-semibold text-neutral-950 dark:text-white">
                  {isEditingDetail ? 'Edit Bill' : detailBill.biller_name}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">{detailBill.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailBill(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isEditingDetail && editBillForm ? (
              <form onSubmit={handleSaveDetailEdit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Title"
                    value={editBillForm.title}
                    onChange={e => setEditBillForm({ ...editBillForm, title: e.target.value })}
                    required
                  />
                  <Input
                    label="Provider"
                    value={editBillForm.biller_name}
                    onChange={e => setEditBillForm({ ...editBillForm, biller_name: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    label="Category"
                    options={BILL_CATEGORIES.map(c => ({ value: c, label: c }))}
                    value={editBillForm.category}
                    onChange={e => setEditBillForm({ ...editBillForm, category: e.target.value })}
                  />
                  <Input
                    label="Amount"
                    type="number"
                    value={editBillForm.amount}
                    onChange={e => setEditBillForm({ ...editBillForm, amount: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Due Date"
                    type="date"
                    value={editBillForm.due_date}
                    onChange={e => setEditBillForm({ ...editBillForm, due_date: e.target.value })}
                    required
                  />
                  <Input
                    label="Account / Reference ID"
                    value={editBillForm.account_number}
                    onChange={e => setEditBillForm({ ...editBillForm, account_number: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="ghost" type="button" onClick={() => setIsEditingDetail(false)}>
                    Cancel
                  </Button>
                  <Button variant="primary" type="submit">
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-neutral-500 block">Amount</span>
                    <span className="text-lg font-semibold tabular-nums text-neutral-950 dark:text-white">
                      {formatINR(detailBill.amount)}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Status</span>
                    <div className="mt-1">{statusBadge(detailBill.status)}</div>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Category</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-200">{detailBill.category}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Due Date</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-200">{formatDate(detailBill.due_date)}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Account / Identifier</span>
                    <span className="font-mono text-neutral-900 dark:text-neutral-200">{detailBill.account_number || '—'}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Frequency & Autopay</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-200 capitalize">
                      {detailBill.frequency} · {detailBill.autopay_enabled ? 'Autopay On' : 'Manual'}
                    </span>
                  </div>
                </div>

                {detailBill.notes && (
                  <p className="text-xs text-neutral-500 border-t border-neutral-200 dark:border-white/[0.08] pt-3">
                    {detailBill.notes}
                  </p>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-neutral-200 dark:border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteBill(detailBill.id);
                        setDetailBill(null);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-600 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                    {onUpdateBill && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(detailBill)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                    )}
                    {onUpdateBill && detailBill.status === 'paid' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateBill(detailBill.id, {
                            status: detailBill.autopay_enabled ? 'autopay' : 'due',
                            last_paid_date: null,
                          });
                          setDetailBill(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Mark as Unpaid
                      </button>
                    )}
                  </div>

                  {detailBill.status !== 'paid' && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Check className="w-3.5 h-3.5" />}
                      onClick={() => handleOpenPay(detailBill)}
                    >
                      Mark Paid
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pay Bill Modal */}
      <Modal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        title="Record Bill Payment"
        description={`Clear ${selectedBillForPay?.biller_name} (${formatINR(selectedBillForPay?.amount)})`}
      >
        <form onSubmit={handleConfirmPayment} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Payment Method"
              options={[
                { value: 'UPI', label: 'UPI' },
                { value: 'Net Banking', label: 'Net Banking' },
                { value: 'Credit Card', label: 'Credit Card' },
                { value: 'Debit Card', label: 'Debit Card' },
                { value: 'Cash', label: 'Cash' },
              ]}
              value={payData.payment_method}
              onChange={e => setPayData({ ...payData, payment_method: e.target.value })}
            />
            <Input
              label="Payment Date"
              type="date"
              value={payData.payment_date}
              onChange={e => setPayData({ ...payData, payment_date: e.target.value })}
            />
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl border border-neutral-200 dark:border-white/10 cursor-pointer">
            <span className="text-xs font-medium text-neutral-900 dark:text-white">
              Also record in monthly expenses
            </span>
            <input
              type="checkbox"
              checked={payData.record_expense}
              onChange={e => setPayData({ ...payData, record_expense: e.target.checked })}
              className="w-4 h-4 accent-neutral-950 dark:accent-white"
            />
          </label>

          <Input
            label="Reference / Notes"
            value={payData.notes}
            onChange={e => setPayData({ ...payData, notes: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsPayModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Confirm Payment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Bill Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Household Bill"
        description="Add a recurring utility, EMI, insurance, or household obligation"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Bill Title"
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              required
            />
            <Input
              label="Provider / Biller Name"
              value={formData.biller_name}
              onChange={e => setFormData({ ...formData, biller_name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              options={BILL_CATEGORIES.map(c => ({ value: c, label: c }))}
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value })}
            />
            <Input
              label="Account / Consumer ID"
              value={formData.account_number}
              onChange={e => setFormData({ ...formData, account_number: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Amount"
              type="number"
              value={formData.amount}
              onChange={e => setFormData({ ...formData, amount: e.target.value })}
              required
            />
            <Input
              label="Due Date"
              type="date"
              value={formData.due_date}
              onChange={e => setFormData({ ...formData, due_date: e.target.value })}
              required
            />
            <Select
              label="Frequency"
              options={[
                { value: 'monthly', label: 'Monthly' },
                { value: 'bi-monthly', label: 'Bi-Monthly' },
                { value: 'quarterly', label: 'Quarterly' },
                { value: 'annually', label: 'Annually' },
              ]}
              value={formData.frequency}
              onChange={e => setFormData({ ...formData, frequency: e.target.value })}
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-neutral-200 dark:border-white/10 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.autopay_enabled}
              onChange={e => setFormData({ ...formData, autopay_enabled: e.target.checked })}
              className="w-4 h-4 accent-neutral-950 dark:accent-white"
            />
            <span className="text-xs font-medium text-neutral-900 dark:text-white">
              Autopay mandate enabled
            </span>
          </label>

          <Input
            label="Notes"
            value={formData.notes}
            onChange={e => setFormData({ ...formData, notes: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Bill
            </Button>
          </div>
        </form>
      </Modal>

      {/* Review Detected Gmail Bill Modal */}
      <Modal
        isOpen={!!reviewTarget}
        onClose={() => setReviewTarget(null)}
        title="Verify Detected Record"
        description={reviewTarget?.subject}
      >
        <form onSubmit={handleApproveDetected} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Provider / Merchant"
              value={reviewForm.provider_name}
              onChange={e => setReviewForm({ ...reviewForm, provider_name: e.target.value })}
              required
            />
            <Input
              label="Amount"
              type="number"
              step="0.01"
              value={reviewForm.amount}
              onChange={e => setReviewForm({ ...reviewForm, amount: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              options={BILL_CATEGORIES.map(c => ({ value: c, label: c }))}
              value={reviewForm.category}
              onChange={e => setReviewForm({ ...reviewForm, category: e.target.value })}
            />
            <Input
              label="Due / Payment Date"
              type="date"
              value={reviewForm.due_date}
              onChange={e => setReviewForm({ ...reviewForm, due_date: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Transaction / Account Ref"
              value={reviewForm.transaction_ref}
              onChange={e => setReviewForm({ ...reviewForm, transaction_ref: e.target.value })}
            />
            <Select
              label="Add As"
              options={[
                { value: 'bill', label: 'Household Bill' },
                { value: 'expense', label: 'Expense Transaction' },
              ]}
              value={reviewForm.record_type}
              onChange={e => setReviewForm({ ...reviewForm, record_type: e.target.value as 'bill' | 'expense' })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Approve & Add
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
