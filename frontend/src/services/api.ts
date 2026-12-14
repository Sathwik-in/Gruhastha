import {
  User, Household, Expense, Bill, Budget,
  Subscription, Asset, Document, Notification, AnalyticsOverview,
  ServiceLog, GmailStatus, DetectedEmailBill
} from '../types';

const API_BASE = '/api';

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('gruhastha_token') || localStorage.getItem('grihastha_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Login failed');
    return res.json();
  },

  async register(data: { email: string; password: string; full_name: string; phone?: string }): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Registration failed');
    return res.json();
  },

  async getCurrentUser(): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to get current user');
    return res.json();
  },

  async getAllUsers(): Promise<User[]> {
    const res = await fetch(`${API_BASE}/auth/users`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async switchUser(userId: string): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/switch-user/${userId}`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to switch user');
    return res.json();
  },

  async wipeDatabase(): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/auth/wipe-database`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to reset database');
    return res.json();
  },

  async seedDemoData(): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/auth/seed-demo`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to seed demo data');
    return res.json();
  },

  // Households
  async getCurrentHousehold(): Promise<Household> {
    const res = await fetch(`${API_BASE}/households/current`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch household');
    return res.json();
  },

  async inviteMember(householdId: string, email: string, role: string, relationship_label: string) {
    const res = await fetch(`${API_BASE}/households/${householdId}/invite`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ email, role, relationship_label }),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Failed to invite member');
    return res.json();
  },

  async removeMember(householdId: string, memberId: string) {
    const res = await fetch(`${API_BASE}/households/${householdId}/members/${memberId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to remove member');
    return res.json();
  },

  async resetCleanHousehold(householdId: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/households/${householdId}/reset-clean`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Failed to reset household');
    return res.json();
  },

  async setupHouseholdWizard(householdId: string, data: any): Promise<Household> {
    const res = await fetch(`${API_BASE}/households/${householdId}/setup-wizard`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Failed to complete household setup');
    return res.json();
  },

  // Expenses
  async getExpenses(params: { household_id: string; month?: string; category?: string; payment_method?: string; type?: string; is_shared?: boolean }): Promise<Expense[]> {
    const query = new URLSearchParams();
    query.set('household_id', params.household_id);
    if (params.month) query.set('month', params.month);
    if (params.category) query.set('category', params.category);
    if (params.payment_method) query.set('payment_method', params.payment_method);
    if (params.type) query.set('type', params.type);
    if (params.is_shared !== undefined) query.set('is_shared', String(params.is_shared));

    const res = await fetch(`${API_BASE}/expenses?${query.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async createExpense(data: Partial<Expense> & { household_id: string; title: string; amount: number; date: string; category: string }): Promise<Expense> {
    const res = await fetch(`${API_BASE}/expenses`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Failed to add transaction');
    return res.json();
  },

  async updateExpense(id: string, data: Partial<Expense>): Promise<Expense> {
    const res = await fetch(`${API_BASE}/expenses/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update expense');
    return res.json();
  },

  async deleteExpense(id: string) {
    const res = await fetch(`${API_BASE}/expenses/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete expense');
    return res.json();
  },

  // Bills
  async getBills(household_id: string, status?: string, category?: string): Promise<Bill[]> {
    const query = new URLSearchParams({ household_id });
    if (status) query.set('status', status);
    if (category) query.set('category', category);

    const res = await fetch(`${API_BASE}/bills?${query.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async createBill(data: Partial<Bill> & { household_id: string; title: string; biller_name: string; category: string; amount: number; due_date: string }): Promise<Bill> {
    const res = await fetch(`${API_BASE}/bills`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create bill');
    return res.json();
  },

  async updateBill(id: string, data: Partial<Bill>): Promise<Bill> {
    const res = await fetch(`${API_BASE}/bills/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update bill');
    return res.json();
  },

  async payBill(id: string, req: { payment_method: string; payment_date?: string; record_expense?: boolean; notes?: string }): Promise<Bill> {
    const res = await fetch(`${API_BASE}/bills/${id}/pay`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(req),
    });
    if (!res.ok) throw new Error('Failed to pay bill');
    return res.json();
  },

  async deleteBill(id: string) {
    const res = await fetch(`${API_BASE}/bills/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete bill');
    return res.json();
  },

  // Budgets
  async getBudgets(household_id: string, month?: string): Promise<Budget[]> {
    const query = new URLSearchParams({ household_id });
    if (month) query.set('month', month);

    const res = await fetch(`${API_BASE}/budgets?${query.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async createOrUpdateBudget(data: { household_id: string; category: string; monthly_limit: number; alert_threshold_percent?: number }): Promise<Budget> {
    const res = await fetch(`${API_BASE}/budgets`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to set budget');
    return res.json();
  },

  async deleteBudget(id: string) {
    const res = await fetch(`${API_BASE}/budgets/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete budget');
    return res.json();
  },

  // Subscriptions
  async getSubscriptions(household_id: string): Promise<Subscription[]> {
    const res = await fetch(`${API_BASE}/subscriptions?household_id=${household_id}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async createSubscription(data: Partial<Subscription> & { household_id: string; name: string; cost: number; renewal_date: string }): Promise<Subscription> {
    const res = await fetch(`${API_BASE}/subscriptions`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create subscription');
    return res.json();
  },

  async toggleSubscription(id: string): Promise<Subscription> {
    const res = await fetch(`${API_BASE}/subscriptions/${id}/toggle-status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to toggle subscription');
    return res.json();
  },

  async deleteSubscription(id: string) {
    const res = await fetch(`${API_BASE}/subscriptions/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete subscription');
    return res.json();
  },

  // Assets
  async getAssets(household_id: string, category?: string): Promise<Asset[]> {
    const query = new URLSearchParams({ household_id });
    if (category) query.set('category', category);
    const res = await fetch(`${API_BASE}/assets?${query.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async createAsset(data: Partial<Asset> & { household_id: string; name: string; category: string; brand: string }): Promise<Asset> {
    const res = await fetch(`${API_BASE}/assets`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to add asset');
    return res.json();
  },

  async addServiceLog(assetId: string, log: ServiceLog): Promise<Asset> {
    const res = await fetch(`${API_BASE}/assets/${assetId}/service-logs`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(log),
    });
    if (!res.ok) throw new Error('Failed to add service log');
    return res.json();
  },

  async deleteAsset(id: string) {
    const res = await fetch(`${API_BASE}/assets/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete asset');
    return res.json();
  },

  // Documents
  async getDocuments(household_id: string, category?: string): Promise<Document[]> {
    const query = new URLSearchParams({ household_id });
    if (category) query.set('category', category);
    const res = await fetch(`${API_BASE}/documents?${query.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async uploadDocument(formData: FormData): Promise<Document> {
    const token = localStorage.getItem('gruhastha_token') || localStorage.getItem('grihastha_token');
    const headers: HeadersInit = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}/documents/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to upload document');
    return res.json();
  },

  async deleteDocument(id: string) {
    const res = await fetch(`${API_BASE}/documents/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete document');
    return res.json();
  },

  // Analytics
  async getAnalytics(household_id: string, months_count: number = 6): Promise<AnalyticsOverview> {
    const res = await fetch(`${API_BASE}/analytics/overview?household_id=${household_id}&months_count=${months_count}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to load analytics');
    return res.json();
  },

  // Notifications
  async getNotifications(household_id: string): Promise<Notification[]> {
    const res = await fetch(`${API_BASE}/notifications?household_id=${household_id}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async markNotificationRead(id: string): Promise<Notification> {
    const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  async markAllNotificationsRead(household_id: string) {
    const res = await fetch(`${API_BASE}/notifications/read-all?household_id=${household_id}`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  async updateMe(data: { full_name?: string; phone?: string; avatar_url?: string }): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update profile');
    return res.json();
  },

  async changePassword(old_password: string, new_password: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ old_password, new_password }),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Failed to change password');
    return res.json();
  },

  async forgotPassword(email: string, new_password: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, new_password }),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Failed to reset password');
    return res.json();
  },

  async completeOnboarding(data: {
    household_name?: string;
    currency: string;
    timezone: string;
    selected_bill_categories: string[];
    monthly_tracking_enabled: boolean;
    bill_reminders_enabled: boolean;
    autopay_tracking_enabled: boolean;
  }): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/complete-onboarding`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to complete onboarding');
    return res.json();
  },

  async updateHouseholdSettings(household_id: string, data: {
    name?: string;
    currency?: string;
    timezone?: string;
    preferences?: Record<string, any>;
  }): Promise<Household> {
    const res = await fetch(`${API_BASE}/households/${household_id}/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update settings');
    return res.json();
  },

  async exportHouseholdData(household_id: string, saveToDownloads = true): Promise<any> {
    const res = await fetch(`${API_BASE}/households/${household_id}/export?save_to_downloads=${saveToDownloads}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to export data');
    return res.json();
  },

  // Gmail Integration
  async getGmailStatus(): Promise<GmailStatus> {
    const res = await fetch(`${API_BASE}/gmail/status`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to get Gmail status');
    return res.json();
  },

  async saveGmailConfig(client_id: string, client_secret: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/gmail/config`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ client_id, client_secret }),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Failed to save OAuth configuration');
    return res.json();
  },

  async getGmailAuthUrl(): Promise<{ auth_url: string }> {
    const res = await fetch(`${API_BASE}/gmail/auth-url`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error((await res.json()).detail || 'Failed to start Gmail OAuth');
    return res.json();
  },

  async syncGmail(): Promise<{ newly_detected: number; status: string }> {
    const res = await fetch(`${API_BASE}/gmail/sync`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).detail || 'Gmail sync failed');
    return res.json();
  },

  async getDetectedBills(status?: string): Promise<DetectedEmailBill[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    const res = await fetch(`${API_BASE}/gmail/detected${query}`, { headers: getAuthHeaders() });
    if (!res.ok) return [];
    return res.json();
  },

  async approveDetectedBill(id: string, data: {
    provider_name: string;
    amount: number;
    due_date?: string;
    payment_date?: string;
    transaction_ref?: string;
    category: string;
    record_type: 'bill' | 'expense';
    autopay_enabled: boolean;
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/gmail/detected/${id}/approve`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to approve detected record');
    return res.json();
  },

  async ignoreDetectedBill(id: string) {
    const res = await fetch(`${API_BASE}/gmail/detected/${id}/ignore`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to ignore detected record');
    return res.json();
  },

  async disconnectGmail() {
    const res = await fetch(`${API_BASE}/gmail/disconnect`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to disconnect Gmail');
    return res.json();
  },

  async dismissNotification(id: string) {
    const res = await fetch(`${API_BASE}/notifications/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return res.json();
  }
};
