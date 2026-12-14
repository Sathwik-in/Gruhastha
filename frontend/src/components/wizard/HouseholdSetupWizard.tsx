import React, { useState } from 'react';
import { Check, ArrowRight, ArrowLeft, Mail, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHousehold } from '../../context/HouseholdContext';
import { api } from '../../services/api';
import { Button } from '../ui/Button';

interface HouseholdSetupWizardProps {
  onComplete: () => Promise<void>;
}

const EXPENSE_CATEGORIES = [
  'Electricity',
  'Water',
  'Broadband',
  'LPG',
  'Insurance',
  'Loan EMIs',
  'Other recurring expenses',
];

export const HouseholdSetupWizard: React.FC<HouseholdSetupWizardProps> = ({ onComplete }) => {
  const { completeOnboarding } = useAuth();
  const { refreshHousehold } = useHousehold();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Step 1: Basic Information (strictly empty, no sample values, no city/location)
  const [householdName, setHouseholdName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [timezone, setTimezone] = useState('Asia/Kolkata');

  // Step 2: Household Expenses
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  // Step 3: Financial Preferences
  const [monthlyTracking, setMonthlyTracking] = useState(true);
  const [billReminders, setBillReminders] = useState(true);
  const [autopayTracking, setAutopayTracking] = useState(true);

  // Step 4: Integrations
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailMsg, setGmailMsg] = useState('');

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleConnectGmail = async () => {
    setGmailMsg('');
    try {
      const { auth_url } = await api.getGmailAuthUrl();
      const popup = window.open(auth_url, 'gruhastha-gmail-oauth', 'width=520,height=640');
      const onMsg = (e: MessageEvent) => {
        if (e.data?.type === 'gmail-oauth') {
          window.removeEventListener('message', onMsg);
          if (e.data.success) {
            setGmailConnected(true);
            setGmailMsg('Gmail connected.');
          }
          popup?.close();
        }
      };
      window.addEventListener('message', onMsg);
    } catch (err: any) {
      setGmailMsg(err.message || 'You can configure and connect Gmail anytime in Settings.');
    }
  };

  const handleFinish = async () => {
    try {
      setSaving(true);
      await completeOnboarding({
        household_name: householdName.trim() || undefined,
        currency,
        timezone,
        selected_bill_categories: selectedCategories,
        monthly_tracking_enabled: monthlyTracking,
        bill_reminders_enabled: billReminders,
        autopay_tracking_enabled: autopayTracking,
      });
      await refreshHousehold();
      await onComplete();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-black text-neutral-950 dark:text-white flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg space-y-8 animate-in fade-in duration-300">
        {/* Top Brand + Progress Indicator */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight inline-flex items-baseline">
                <span>Gruhastha</span>
                <span className="w-1.5 h-1.5 ml-0.5 rounded-full bg-emerald-500 inline-block" />
              </span>
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-neutral-200/80 text-neutral-700 dark:bg-white/[0.08] dark:text-neutral-300 border border-neutral-300/70 dark:border-white/15">
                ALPHA
              </span>
            </div>
            <span className="text-xs text-neutral-500 font-medium">
              Step {step} of 5
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map(n => (
              <div
                key={n}
                className={`h-1 rounded-full transition-colors duration-300 ${
                  n <= step ? 'bg-neutral-950 dark:bg-white' : 'bg-neutral-200 dark:bg-white/10'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="space-y-6">
          {/* Step 1: Basic Information */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Basic information</h1>
                <p className="text-xs text-neutral-500 mt-1">
                  Set up your workspace name, currency, and time zone.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="wizard-household-name" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5">
                    Household name
                  </label>
                  <input
                    id="wizard-household-name"
                    type="text"
                    value={householdName}
                    onChange={e => setHouseholdName(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-neutral-500 dark:focus:border-white/30"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="wizard-currency" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5">
                      Currency
                    </label>
                    <select
                      id="wizard-currency"
                      value={currency}
                      onChange={e => setCurrency(e.target.value)}
                      className="w-full rounded-xl bg-white dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-neutral-500 dark:focus:border-white/30"
                    >
                      <option value="INR" className="bg-white dark:bg-neutral-950">INR (₹)</option>
                      <option value="USD" className="bg-white dark:bg-neutral-950">USD ($)</option>
                      <option value="EUR" className="bg-white dark:bg-neutral-950">EUR (€)</option>
                      <option value="GBP" className="bg-white dark:bg-neutral-950">GBP (£)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="wizard-timezone" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5">
                      Time zone
                    </label>
                    <select
                      id="wizard-timezone"
                      value={timezone}
                      onChange={e => setTimezone(e.target.value)}
                      className="w-full rounded-xl bg-white dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-neutral-500 dark:focus:border-white/30"
                    >
                      <option value="Asia/Kolkata" className="bg-white dark:bg-neutral-950">Asia/Kolkata</option>
                      <option value="UTC" className="bg-white dark:bg-neutral-950">UTC</option>
                      <option value="America/New_York" className="bg-white dark:bg-neutral-950">America/New_York</option>
                      <option value="Europe/London" className="bg-white dark:bg-neutral-950">Europe/London</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Household Expenses */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Household expenses</h1>
                <p className="text-xs text-neutral-500 mt-1">
                  Select the bill categories you want to track.
                </p>
              </div>

              <div className="divide-y divide-neutral-200 dark:divide-white/[0.08] border-y border-neutral-200 dark:border-white/[0.08]">
                {EXPENSE_CATEGORIES.map(cat => {
                  const selected = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className="w-full py-3.5 flex items-center justify-between text-left text-sm transition-colors"
                    >
                      <span className={selected ? 'font-medium text-neutral-950 dark:text-white' : 'text-neutral-600 dark:text-neutral-400'}>
                        {cat}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                          selected
                            ? 'bg-neutral-950 border-neutral-950 text-white dark:bg-white dark:border-white dark:text-neutral-950'
                            : 'border-neutral-300 dark:border-white/20'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Financial Preferences */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Financial preferences</h1>
                <p className="text-xs text-neutral-500 mt-1">
                  Choose how Gruhastha tracks cash flow and upcoming obligations.
                </p>
              </div>

              <div className="divide-y divide-neutral-200 dark:divide-white/[0.08] border-y border-neutral-200 dark:border-white/[0.08]">
                <label className="py-4 flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="text-sm font-medium">Monthly expense tracking</p>
                    <p className="text-xs text-neutral-500 mt-0.5">Monitor inflow, outflow, and savings trends</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={monthlyTracking}
                    onChange={e => setMonthlyTracking(e.target.checked)}
                    className="w-4 h-4 accent-neutral-950 dark:accent-white"
                  />
                </label>

                <label className="py-4 flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="text-sm font-medium">Reminder preferences</p>
                    <p className="text-xs text-neutral-500 mt-0.5">Receive reminders before bills and policies are due</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={billReminders}
                    onChange={e => setBillReminders(e.target.checked)}
                    className="w-4 h-4 accent-neutral-950 dark:accent-white"
                  />
                </label>

                <label className="py-4 flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="text-sm font-medium">Recurring payment preferences</p>
                    <p className="text-xs text-neutral-500 mt-0.5">Separate autopay mandates from manual bills</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autopayTracking}
                    onChange={e => setAutopayTracking(e.target.checked)}
                    className="w-4 h-4 accent-neutral-950 dark:accent-white"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Step 4: Integrations */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Connect Gmail</h1>
                <p className="text-xs text-neutral-500 mt-1">
                  Optionally link your Gmail account for email-based bill detection.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-neutral-200 dark:border-white/10 space-y-4">
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-neutral-500 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Automatic bill & receipt detection</p>
                    <p className="text-xs text-neutral-500 leading-relaxed">
                      Gruhastha uses read-only Google OAuth access to identify electricity, water, broadband, LPG, EMI, and insurance emails. Every detected record waits for your confirmation before being saved.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  {gmailConnected ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <Check className="w-4 h-4" /> Gmail connected
                    </span>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      icon={<ExternalLink className="w-3.5 h-3.5" />}
                      onClick={handleConnectGmail}
                    >
                      Connect Gmail
                    </Button>
                  )}
                </div>

                {gmailMsg && <p className="text-xs text-neutral-500">{gmailMsg}</p>}
              </div>
            </div>
          )}

          {/* Step 5: Completion */}
          {step === 5 && (
            <div className="space-y-4 py-4">
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Check className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight">You are all set</h1>
              <p className="text-sm text-neutral-500 leading-relaxed">
                Your workspace is ready. You can adjust any preference or integration anytime in Settings.
              </p>
            </div>
          )}
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-neutral-200 dark:border-white/[0.08]">
          {step > 1 && step < 5 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => setStep(s => s - 1)}
            >
              Back
            </Button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {step === 4 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStep(5)}
              >
                Skip
              </Button>
            )}

            {step < 5 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={<ArrowRight className="w-4 h-4" />}
                onClick={() => setStep(s => s + 1)}
              >
                Continue
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                loading={saving}
                onClick={handleFinish}
              >
                Go to Dashboard
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
