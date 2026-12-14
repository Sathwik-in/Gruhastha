import React, { useState, useEffect } from 'react';
import { Shell } from './components/layout/Shell';
import { NavSection } from './components/layout/BottomNav';
import { DashboardView } from './components/dashboard/DashboardView';
import { BillsView } from './components/bills/BillsView';
import { TransactionsView } from './components/transactions/TransactionsView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { DocumentsView } from './components/documents/DocumentsView';
import { SettingsView } from './components/settings/SettingsView';
import { VisitorWelcomeView } from './components/auth/VisitorWelcomeView';
import { HouseholdSetupWizard } from './components/wizard/HouseholdSetupWizard';
import { Modal } from './components/ui/Modal';
import { Input } from './components/ui/Input';
import { Select } from './components/ui/Select';
import { Button } from './components/ui/Button';

import { useAuth, AuthProvider } from './context/AuthContext';
import { useHousehold, HouseholdProvider } from './context/HouseholdContext';
import { ThemeProvider } from './context/ThemeContext';
import { api } from './services/api';
import {
  Expense,
  Bill,
  Subscription,
  Document,
  AnalyticsOverview
} from './types';

const MainApp: React.FC = () => {
  const { user, logout } = useAuth();
  const { household } = useHousehold();

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [loading, setLoading] = useState(true);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);

  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddData, setQuickAddData] = useState({
    title: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    category: 'Groceries & Essentials',
    type: 'expense',
    payment_method: 'UPI',
    notes: '',
  });

  const [payBillTarget, setPayBillTarget] = useState<Bill | null>(null);
  const [payBillData, setPayBillData] = useState({
    payment_method: 'UPI',
    payment_date: new Date().toISOString().split('T')[0],
    record_expense: true,
    notes: 'Paid via UPI',
  });

  const loadAllData = async () => {
    if (!household) return;
    try {
      const [
        expList,
        billList,
        subList,
        docList,
        analyticData,
      ] = await Promise.all([
        api.getExpenses({ household_id: household.id }),
        api.getBills(household.id),
        api.getSubscriptions(household.id),
        api.getDocuments(household.id),
        api.getAnalytics(household.id),
      ]);

      setExpenses(expList);
      setBills(billList);
      setSubscriptions(subList);
      setDocuments(docList);
      setAnalytics(analyticData);
    } catch (err) {
      console.error('Failed to load workspace data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (household && user?.has_completed_onboarding !== false) {
      setLoading(true);
      loadAllData();
    } else if (!household) {
      setLoading(false);
    }
  }, [household?.id, user?.id, user?.has_completed_onboarding]);

  // Show onboarding wizard ONLY for genuinely new users who haven't completed onboarding
  if (user && user.has_completed_onboarding === false) {
    return <HouseholdSetupWizard onComplete={loadAllData} />;
  }

  // Expense Handlers
  const handleDeleteExpense = async (id: string) => {
    await api.deleteExpense(id);
    await loadAllData();
  };

  // Bills Handlers
  const handleAddBill = async (data: any) => {
    await api.createBill(data);
    await loadAllData();
  };
  const handleUpdateBill = async (id: string, data: any) => {
    await api.updateBill(id, data);
    await loadAllData();
  };
  const handlePayBill = async (id: string, payload: any) => {
    await api.payBill(id, payload);
    await loadAllData();
  };
  const handleDeleteBill = async (id: string) => {
    await api.deleteBill(id);
    await loadAllData();
  };

  // Documents Handlers
  const handleUploadDocument = async (fd: FormData) => {
    await api.uploadDocument(fd);
    await loadAllData();
  };
  const handleDeleteDocument = async (id: string) => {
    await api.deleteDocument(id);
    await loadAllData();
  };

  // Quick Add Transaction
  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAddData.title || !quickAddData.amount || !household) return;

    await api.createExpense({
      household_id: household.id,
      title: quickAddData.title,
      amount: parseFloat(quickAddData.amount),
      date: quickAddData.date,
      category: quickAddData.category,
      type: quickAddData.type as any,
      payment_method: quickAddData.payment_method,
      is_shared: true,
      notes: quickAddData.notes,
    });
    setIsQuickAddOpen(false);
    setQuickAddData({ ...quickAddData, title: '', amount: '', notes: '' });
    await loadAllData();
  };

  const handleConfirmPayBillModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payBillTarget) return;
    await api.payBill(payBillTarget.id, payBillData);
    setPayBillTarget(null);
    await loadAllData();
  };

  const pendingBillsCount = bills.filter(b => b.status === 'due' || b.status === 'overdue').length;

  const primaryActionLabel =
    activeSection === 'home' || activeSection === 'analytics' || activeSection === 'transactions'
      ? 'Add Entry'
      : undefined;

  const onPrimaryAction =
    activeSection === 'home' || activeSection === 'analytics' || activeSection === 'transactions'
      ? () => setIsQuickAddOpen(true)
      : undefined;

  return (
    <Shell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      timezone={household?.timezone}
      primaryActionLabel={primaryActionLabel}
      onPrimaryAction={onPrimaryAction}
      pendingBillsCount={pendingBillsCount}
      userFullName={user?.full_name}
      userAvatarUrl={user?.avatar_url}
      onLogout={logout}
    >
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-3">
          <div className="w-6 h-6 border-2 border-neutral-900 dark:border-white border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-neutral-500">Loading workspace...</p>
        </div>
      ) : (
        <>
          {activeSection === 'home' && (
            <DashboardView
              analytics={analytics}
              expenses={expenses}
              bills={bills}
              subscriptions={subscriptions}
              householdName={household?.name}
              onOpenAddExpense={() => setIsQuickAddOpen(true)}
              onOpenPayBill={(b) => setPayBillTarget(b)}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'bills' && (
            <BillsView
              bills={bills}
              onAddBill={handleAddBill}
              onUpdateBill={handleUpdateBill}
              onPayBill={handlePayBill}
              onDeleteBill={handleDeleteBill}
              onReloadAll={loadAllData}
            />
          )}

          {activeSection === 'transactions' && (
            <TransactionsView
              expenses={expenses}
              onOpenAddExpense={() => setIsQuickAddOpen(true)}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsView
              analytics={analytics}
              subscriptions={subscriptions}
            />
          )}

          {activeSection === 'vault' && (
            <DocumentsView
              documents={documents}
              onUploadDocument={handleUploadDocument}
              onDeleteDocument={handleDeleteDocument}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              onNavigateBillsGmail={() => setActiveSection('bills')}
              onReloadAll={loadAllData}
            />
          )}
        </>
      )}

      {/* Quick Add Transaction Modal */}
      <Modal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        title="Record Transaction"
        description="Log an expense or income entry"
      >
        <form onSubmit={handleQuickAddSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-neutral-100 dark:bg-white/[0.04]">
            <button
              type="button"
              onClick={() => setQuickAddData({ ...quickAddData, type: 'expense', category: 'Groceries & Essentials' })}
              className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                quickAddData.type === 'expense'
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-500'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setQuickAddData({ ...quickAddData, type: 'income', category: 'Income' })}
              className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                quickAddData.type === 'income'
                  ? 'bg-emerald-600 text-white'
                  : 'text-neutral-500'
              }`}
            >
              Income
            </button>
          </div>

          <Input
            label="Title"
            value={quickAddData.title}
            onChange={e => setQuickAddData({ ...quickAddData, title: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Amount"
              type="number"
              value={quickAddData.amount}
              onChange={e => setQuickAddData({ ...quickAddData, amount: e.target.value })}
              required
            />
            <Input
              label="Date"
              type="date"
              value={quickAddData.date}
              onChange={e => setQuickAddData({ ...quickAddData, date: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              options={[
                { value: 'Groceries & Essentials', label: 'Groceries & Essentials' },
                { value: 'Utilities & Bills', label: 'Utilities & Bills' },
                { value: 'Dining & Food', label: 'Dining & Food' },
                { value: 'Transport & Fuel', label: 'Transport & Fuel' },
                { value: 'Health & Medical', label: 'Health & Medical' },
                { value: 'EMI / Loan', label: 'EMI / Loan' },
                { value: 'Insurance', label: 'Insurance' },
                { value: 'Income', label: 'Salary / Income' },
                { value: 'Other', label: 'Other' },
              ]}
              value={quickAddData.category}
              onChange={e => setQuickAddData({ ...quickAddData, category: e.target.value })}
            />
            <Select
              label="Payment Method"
              options={[
                { value: 'UPI', label: 'UPI' },
                { value: 'Credit Card', label: 'Credit Card' },
                { value: 'Net Banking', label: 'Net Banking' },
                { value: 'Debit Card', label: 'Debit Card' },
                { value: 'Cash', label: 'Cash' },
              ]}
              value={quickAddData.payment_method}
              onChange={e => setQuickAddData({ ...quickAddData, payment_method: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <Button variant="ghost" type="button" onClick={() => setIsQuickAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Record
            </Button>
          </div>
        </form>
      </Modal>

      {/* Pay Bill Modal */}
      <Modal
        isOpen={!!payBillTarget}
        onClose={() => setPayBillTarget(null)}
        title="Record Bill Payment"
        description={`Clear payment for ${payBillTarget?.biller_name}`}
      >
        <form onSubmit={handleConfirmPayBillModal} className="space-y-4">
          <div className="p-4 rounded-xl border border-neutral-200 dark:border-white/10">
            <p className="text-xs text-neutral-500">{payBillTarget?.biller_name}</p>
            <p className="mt-1 font-semibold text-xl tabular-nums text-neutral-950 dark:text-white">
              ₹{payBillTarget?.amount?.toLocaleString('en-IN')}
            </p>
          </div>

          <Select
            label="Payment Method"
            options={[
              { value: 'UPI', label: 'UPI' },
              { value: 'Net Banking', label: 'Net Banking' },
              { value: 'Credit Card', label: 'Credit Card' },
              { value: 'Debit Card', label: 'Debit Card' },
            ]}
            value={payBillData.payment_method}
            onChange={e => setPayBillData({ ...payBillData, payment_method: e.target.value })}
          />

          <label className="flex items-center justify-between p-3 rounded-xl border border-neutral-200 dark:border-white/10 cursor-pointer">
            <span className="text-xs font-medium text-neutral-900 dark:text-white">
              Record in monthly expenses
            </span>
            <input
              type="checkbox"
              checked={payBillData.record_expense}
              onChange={e => setPayBillData({ ...payBillData, record_expense: e.target.checked })}
              className="w-4 h-4 accent-neutral-950 dark:accent-white"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-3">
            <Button variant="ghost" type="button" onClick={() => setPayBillTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Confirm Payment
            </Button>
          </div>
        </form>
      </Modal>
    </Shell>
  );
};

const AppGate: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-black flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-neutral-900 dark:border-white border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <VisitorWelcomeView onSuccess={() => {}} />;
  }

  return <MainApp />;
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <HouseholdProvider>
          <AppGate />
        </HouseholdProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
