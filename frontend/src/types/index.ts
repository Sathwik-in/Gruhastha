export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  has_completed_onboarding?: boolean;
  created_at?: string;
}

export interface Household {
  id: string;
  name: string;
  address?: string;
  city?: string;
  currency: string;
  timezone: string;
  preferences_json?: string;
  created_at: string;
}

export interface Expense {
  id: string;
  household_id: string;
  user_id: string;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category: string;
  type: 'expense' | 'income' | 'transfer';
  payment_method: string;
  is_shared: boolean;
  paid_by?: string;
  split_details?: string;
  notes?: string;
  receipt_url?: string;
  created_at?: string;
}

export interface Bill {
  id: string;
  household_id: string;
  title: string;
  biller_name: string;
  category: string;
  account_number?: string;
  amount: number;
  due_date: string;
  status: 'due' | 'paid' | 'overdue' | 'autopay';
  is_recurring: boolean;
  frequency: string;
  autopay_enabled: boolean;
  last_paid_date?: string;
  reminder_days_before: number;
  notes?: string;
  receipt_url?: string;
  created_at?: string;
}

export interface Budget {
  id: string;
  household_id: string;
  category: string;
  monthly_limit: number;
  month?: string;
  alert_threshold_percent: number;
  spent_amount: number;
  utilization_percent: number;
  created_at?: string;
}

export interface Subscription {
  id: string;
  household_id: string;
  name: string;
  category: string;
  cost: number;
  billing_cycle: 'monthly' | 'quarterly' | 'annual';
  renewal_date: string;
  status: 'active' | 'paused' | 'cancelled';
  payment_method: string;
  shared_with_household: boolean;
  reminder_days: number;
  notes?: string;
  created_at?: string;
}

export interface ServiceLog {
  date: string;
  service_type: string;
  technician_or_center?: string;
  cost?: number;
  notes?: string;
}

export interface Asset {
  id: string;
  household_id: string;
  name: string;
  category: string;
  brand: string;
  model_number?: string;
  serial_number?: string;
  purchase_date?: string;
  purchase_price?: number;
  store?: string;
  warranty_expiry?: string;
  extended_warranty: boolean;
  extended_warranty_expiry?: string;
  invoice_url?: string;
  status: 'working' | 'needs_repair' | 'under_service' | 'retired';
  service_logs: string; // JSON string of ServiceLog[]
  notes?: string;
  created_at?: string;
}

export interface Document {
  id: string;
  household_id: string;
  user_id: string;
  title: string;
  category: string;
  file_url: string;
  file_name: string;
  file_size: number;
  file_type?: string;
  expiry_date?: string;
  is_shared: boolean;
  tags?: string;
  notes?: string;
  created_at: string;
}

export interface Notification {
  id: string;
  household_id: string;
  user_id?: string;
  title: string;
  message: string;
  type: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface GmailStatus {
  is_connected: boolean;
  gmail_email?: string | null;
  scopes: string;
  oauth_configured: boolean;
  redirect_uri: string;
  last_sync_at?: string | null;
  last_sync_status: 'never' | 'ready' | 'success' | 'error';
  last_sync_error?: string | null;
  pending_review_count: number;
}

export interface DetectedEmailBill {
  id: string;
  gmail_message_id: string;
  subject: string;
  sender: string;
  received_at?: string;
  provider_name: string;
  amount?: number | null;
  due_date?: string | null;
  payment_date?: string | null;
  transaction_ref?: string | null;
  category: string;
  record_type: 'bill' | 'payment_confirmation' | 'subscription';
  attachment_name?: string | null;
  raw_snippet?: string;
  status: 'pending' | 'approved' | 'ignored';
  created_at?: string;
}

export interface SpendingInsight {
  type: 'positive' | 'warning' | 'amber' | 'info';
  title: string;
  detail: string;
}

export interface AnalyticsOverview {
  cashflow_trend: Array<{
    month: string;
    income: number;
    expense: number;
    savings: number;
  }>;
  category_breakdown: Array<{
    name: string;
    amount: number;
    percentage: number;
    previous_amount?: number;
    mom_change_percent?: number | null;
  }>;
  payment_method_breakdown: Array<{
    name: string;
    amount: number;
  }>;
  commitments_analysis: {
    fixed_commitments: number;
    discretionary_spending: number;
    fixed_ratio: number;
  };
  month_over_month?: {
    income_change_percent: number | null;
    expense_change_percent: number | null;
    previous_income: number;
    previous_expense: number;
  };
  forecast?: {
    estimated_monthly_expenses: number;
    predicted_recurring_payments: number;
    expected_monthly_savings: number;
    upcoming_obligations_total: number;
    upcoming_7d_count: number;
    upcoming_7d_total: number;
  };
  recurring_analysis?: {
    active_subscriptions_count: number;
    monthly_subscriptions_total: number;
    monthly_recurring_bills_total: number;
    total_monthly_recurring: number;
    projected_annual_recurring: number;
  };
  spending_insights?: SpendingInsight[];
  key_metrics: {
    current_month_income: number;
    current_month_expense: number;
    net_savings: number;
    savings_rate_percent: number;
    daily_burn_rate: number;
    active_subscriptions_count: number;
    unpaid_bills_count: number;
    outstanding_bills_total?: number;
  };
}
