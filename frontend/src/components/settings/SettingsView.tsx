import React, { useState, useEffect } from 'react';
import {
  Mail,
  RefreshCw,
  Download,
  Shield,
  Sun,
  Moon,
  LogOut,
  Check,
  ExternalLink,
  Camera,
  Lock
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHousehold } from '../../context/HouseholdContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { GmailStatus } from '../../types';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

interface SettingsViewProps {
  onNavigateBillsGmail?: () => void;
  onReloadAll?: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  onNavigateBillsGmail,
  onReloadAll,
}) => {
  const { user, updateProfile, logout } = useAuth();
  const { household, updateSettings, resetCleanHousehold } = useHousehold();
  const { isDarkMode, isExtraDark, toggleTheme, setTheme } = useTheme();

  // Account state
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [hhName, setHhName] = useState(household?.name || '');
  const [showAccountEditor, setShowAccountEditor] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountSaved, setAccountSaved] = useState(false);
  const [exportPath, setExportPath] = useState('');

  // Change Password state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  // Gmail integration state
  const [gmailStatus, setGmailStatus] = useState<GmailStatus | null>(null);
  const [showOAuthSetup, setShowOAuthSetup] = useState(false);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailMsg, setGmailMsg] = useState('');
  const [gmailErr, setGmailErr] = useState('');

  const loadGmailStatus = async () => {
    try {
      const status = await api.getGmailStatus();
      setGmailStatus(status);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadGmailStatus();
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'gmail-oauth') {
        loadGmailStatus();
        if (e.data.success) {
          setGmailMsg('Gmail connected with read-only access.');
          setGmailErr('');
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAccount(true);
    setAccountSaved(false);
    try {
      await updateProfile({ full_name: fullName, phone, avatar_url: avatarUrl });
      if (hhName.trim() && hhName.trim() !== household?.name) {
        await updateSettings({ name: hhName.trim() });
      }
      setAccountSaved(true);
      setTimeout(() => setAccountSaved(false), 2500);
    } finally {
      setSavingAccount(false);
    }
  };

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdErr('');
    setPwdMsg('');
    if (newPassword !== confirmPassword) {
      setPwdErr('New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setPwdErr('New password must be at least 6 characters');
      return;
    }
    try {
      setPwdLoading(true);
      await api.changePassword(oldPassword, newPassword);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg('Password updated successfully');
      setTimeout(() => setPwdMsg(''), 3000);
    } catch (err: any) {
      setPwdErr(err.message || 'Failed to update password');
    } finally {
      setPwdLoading(false);
    }
  };

  const handleSaveOAuthConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setGmailErr('');
    setGmailMsg('');
    try {
      setGmailLoading(true);
      await api.saveGmailConfig(clientId, clientSecret);
      setShowOAuthSetup(false);
      setClientId('');
      setClientSecret('');
      await loadGmailStatus();
      setGmailMsg('OAuth credentials saved securely.');
    } catch (err: any) {
      setGmailErr(err.message || 'Failed to save credentials');
    } finally {
      setGmailLoading(false);
    }
  };

  const handleConnectGmail = async () => {
    setGmailErr('');
    setGmailMsg('');
    try {
      setGmailLoading(true);
      const { auth_url } = await api.getGmailAuthUrl();
      window.open(auth_url, 'gruhastha-gmail-oauth', 'width=520,height=640');
    } catch (err: any) {
      setGmailErr(err.message || 'Unable to start Google OAuth');
      setShowOAuthSetup(true);
    } finally {
      setGmailLoading(false);
    }
  };

  const handleSyncGmail = async () => {
    setGmailErr('');
    setGmailMsg('');
    try {
      setGmailLoading(true);
      const res = await api.syncGmail();
      await loadGmailStatus();
      setGmailMsg(
        res.newly_detected > 0
          ? `Found ${res.newly_detected} new item(s) for review.`
          : 'Synchronization complete. No new financial emails found.'
      );
    } catch (err: any) {
      setGmailErr(err.message || 'Synchronization failed');
    } finally {
      setGmailLoading(false);
    }
  };

  const handleDisconnectGmail = async () => {
    setGmailErr('');
    setGmailMsg('');
    try {
      setGmailLoading(true);
      await api.disconnectGmail();
      await loadGmailStatus();
      setGmailMsg('Gmail disconnected and OAuth token revoked.');
    } catch (err: any) {
      setGmailErr(err.message || 'Failed to disconnect');
    } finally {
      setGmailLoading(false);
    }
  };

  const handleExportData = async () => {
    if (!household) return;
    try {
      const data = await api.exportHouseholdData(household.id, true);
      if (data?.saved_path) {
        setExportPath(data.saved_path);
      } else {
        setExportPath('Downloads folder');
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gruhastha-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setExportPath('');
    }
  };

  const handleResetData = async () => {
    await resetCleanHousehold();
    if (onReloadAll) await onReloadAll();
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-12 animate-in fade-in duration-300">
      {/* 1. Account Information (Collapsed by default; opens via Change Details) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-neutral-950 dark:text-white">Account</h2>
            <p className="text-xs text-neutral-500">Your profile picture, household name, and security</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="primary"
            onClick={() => {
              setShowAccountEditor(prev => !prev);
              if (showAccountEditor) setShowChangePassword(false);
            }}
          >
            {showAccountEditor ? 'Close' : 'Change Details'}
          </Button>
        </div>

        {!showAccountEditor ? (
          <div className="dark-card-gradient p-4 rounded-2xl border border-neutral-200 dark:border-white/[0.08] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-full overflow-hidden bg-black text-white dark:bg-white dark:text-black flex items-center justify-center text-sm font-bold border border-neutral-200 dark:border-white/15 shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                ) : (
                  (fullName || user?.full_name || 'U').trim().charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                  {fullName || user?.full_name}
                </p>
                <p className="text-xs text-neutral-500 truncate">
                  {user?.email} · {hhName || household?.name}
                </p>
              </div>
            </div>
            {accountSaved && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 shrink-0">
                <Check className="w-3.5 h-3.5" /> Saved
              </span>
            )}
          </div>
        ) : (
          <div className="space-y-6 border-t border-neutral-200 dark:border-white/[0.08] pt-5">
            <form onSubmit={handleSaveAccount} className="space-y-5">
              {/* Profile Picture */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full overflow-hidden bg-black text-white dark:bg-white dark:text-black flex items-center justify-center text-lg font-bold border border-neutral-200 dark:border-white/15 shrink-0">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                  ) : (
                    (fullName || user?.full_name || 'U').trim().charAt(0).toUpperCase()
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black hover:bg-neutral-800 text-white dark:bg-white/[0.08] dark:hover:bg-white/[0.14] dark:text-white border border-black dark:border-white/15 text-xs font-medium cursor-pointer transition-colors">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{avatarUrl ? 'Change Photo' : 'Add Profile Picture'}</span>
                    <input type="file" accept="image/*" onChange={handleAvatarFile} className="hidden" />
                  </label>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl('')}
                      className="px-3 py-1.5 rounded-full text-xs text-neutral-500 hover:text-red-500 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required
                />
                <Input
                  label="Email Address"
                  value={user?.email || ''}
                  disabled
                  className="opacity-65 cursor-not-allowed"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Household Name"
                  value={hhName}
                  onChange={e => setHhName(e.target.value)}
                  required
                />
                <Input
                  label="Phone"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" size="sm" variant="primary" loading={savingAccount}>
                  Save Account
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  icon={<Lock className="w-3.5 h-3.5" />}
                  onClick={() => setShowChangePassword(prev => !prev)}
                >
                  {showChangePassword ? 'Hide Password Form' : 'Change Password'}
                </Button>
                {accountSaved && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <Check className="w-3.5 h-3.5" /> Saved
                  </span>
                )}
              </div>
            </form>

            {/* Change Password (only opens when user clicks Change Password) */}
            {showChangePassword && (
              <form onSubmit={handleChangePassword} className="space-y-4 border-t border-neutral-200 dark:border-white/[0.08] pt-5">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-neutral-400" />
                  <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">Change Password</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Current Password"
                    type="password"
                    value={oldPassword}
                    onChange={e => setOldPassword(e.target.value)}
                    placeholder="Enter current password"
                    required
                  />
                  <Input
                    label="New Password"
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                  />
                  <Input
                    label="Confirm New Password"
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    required
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Button type="submit" size="sm" variant="primary" loading={pwdLoading}>
                    Update Password
                  </Button>
                  {pwdMsg && <span className="text-xs text-emerald-600 dark:text-emerald-400">{pwdMsg}</span>}
                  {pwdErr && <span className="text-xs text-red-600 dark:text-red-400">{pwdErr}</span>}
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      {/* 3. Integrations — Gmail OAuth */}
      <section className="space-y-4 border-t border-neutral-200 dark:border-white/[0.08] pt-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-neutral-950 dark:text-white">Integrations</h2>
            <p className="text-xs text-neutral-500">Connected services for automated bill detection</p>
          </div>
          <button
            type="button"
            onClick={() => setShowOAuthSetup(prev => !prev)}
            className="text-xs text-neutral-500 hover:text-neutral-950 dark:hover:text-white underline underline-offset-4"
          >
            {showOAuthSetup ? 'Hide OAuth setup' : 'Configure OAuth'}
          </button>
        </div>

        <div className="dark-card-gradient p-5 rounded-2xl border border-neutral-200 dark:border-white/[0.08] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-neutral-100 dark:bg-white/[0.06] text-neutral-900 dark:text-white shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-neutral-950 dark:text-white">Gmail</p>
                  {gmailStatus?.is_connected && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium">
                      Connected
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {gmailStatus?.is_connected
                    ? `Connected as ${gmailStatus.gmail_email || 'Google Account'}`
                    : 'Detect electricity, broadband, LPG, EMI, insurance, and subscription emails'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {gmailStatus?.is_connected ? (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<RefreshCw className={`w-3.5 h-3.5 ${gmailLoading ? 'animate-spin' : ''}`} />}
                    onClick={handleSyncGmail}
                    disabled={gmailLoading}
                  >
                    Sync Now
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleDisconnectGmail}
                    disabled={gmailLoading}
                  >
                    Disconnect
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<ExternalLink className="w-3.5 h-3.5" />}
                  onClick={handleConnectGmail}
                  loading={gmailLoading}
                >
                  Connect Gmail
                </Button>
              )}
            </div>
          </div>

          {/* Permission Explanation */}
          <div className="text-[11px] text-neutral-500 leading-relaxed border-t border-neutral-200 dark:border-white/[0.06] pt-3 space-y-1">
            <p>
              <strong className="text-neutral-700 dark:text-neutral-300">Permissions:</strong> Uses official Google OAuth 2.0 with strictly read-only access (<code className="text-[10px]">gmail.readonly</code>). Gruhastha never stores your password, never sends or modifies emails, and excludes medical records.
            </p>
            {gmailStatus?.is_connected && (
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <span>
                  Last sync: {gmailStatus.last_sync_at ? new Date(gmailStatus.last_sync_at).toLocaleString() : 'Never'} ({gmailStatus.last_sync_status})
                </span>
                {gmailStatus.pending_review_count > 0 && onNavigateBillsGmail && (
                  <button
                    type="button"
                    onClick={onNavigateBillsGmail}
                    className="font-semibold text-neutral-950 dark:text-white underline underline-offset-4"
                  >
                    Review {gmailStatus.pending_review_count} detected item(s)
                  </button>
                )}
              </div>
            )}
          </div>

          {gmailMsg && <p className="text-xs text-emerald-600 dark:text-emerald-400">{gmailMsg}</p>}
          {gmailErr && <p className="text-xs text-red-600 dark:text-red-400">{gmailErr}</p>}

          {showOAuthSetup && (
            <form onSubmit={handleSaveOAuthConfig} className="pt-3 border-t border-neutral-200 dark:border-white/[0.06] space-y-3">
              <p className="text-[11px] text-neutral-500">
                Redirect URI: <code className="text-[10px] select-all">{gmailStatus?.redirect_uri || 'http://127.0.0.1:8000/api/gmail/callback'}</code>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Google Client ID"
                  value={clientId}
                  onChange={e => setClientId(e.target.value)}
                  required
                />
                <Input
                  label="Google Client Secret"
                  type="password"
                  value={clientSecret}
                  onChange={e => setClientSecret(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" size="sm" variant="secondary" loading={gmailLoading}>
                Save OAuth Credentials
              </Button>
            </form>
          )}
        </div>
      </section>

      {/* 4. Appearance, Privacy, Export & Account Management */}
      <section className="space-y-4 border-t border-neutral-200 dark:border-white/[0.08] pt-8">
        <div>
          <h2 className="text-base font-semibold text-neutral-950 dark:text-white">Privacy, Data & Appearance</h2>
        </div>

        <div className="appearance-gradient-block divide-y divide-neutral-200 dark:divide-white/[0.08] border-y border-neutral-200 dark:border-white/[0.08]">
          <div className="py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-neutral-950 dark:text-white">Theme</p>
              <p className="text-[11px] text-neutral-500">Switch between dark and light appearance</p>
            </div>
            <div className="flex items-center gap-2">
              {isDarkMode && (
                <button
                  type="button"
                  data-glass=""
                  onClick={() => setTheme(isExtraDark ? 'dark' : 'extra-dark')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-medium transition-all active:scale-95 ${
                    isExtraDark
                      ? 'bg-white/[0.16] text-white border-white/30'
                      : 'bg-white/[0.06] text-neutral-300 border-white/15 hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>{isExtraDark ? 'Extra Dark: On' : 'Extra Dark: Off'}</span>
                </button>
              )}
              <button
                type="button"
                data-glass={isDarkMode ? '' : undefined}
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black hover:bg-neutral-800 text-white border border-black dark:bg-white/[0.08] dark:hover:bg-white/[0.14] dark:text-white dark:border-white/15 text-xs font-medium transition-all active:scale-95"
              >
                {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>
          </div>

          <div className="py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-neutral-950 dark:text-white flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-neutral-400" /> Data Security
              </p>
              <p className="text-[11px] text-neutral-500">OAuth tokens are encrypted at rest; medical documents remain strictly private</p>
            </div>
          </div>

          <div className="py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-neutral-950 dark:text-white">Export Financial Data</p>
              <p className="text-[11px] text-neutral-500">Download a complete JSON backup of your bills, expenses, and documents</p>
              {exportPath && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 break-all">
                  Saved to: {exportPath}
                </p>
              )}
            </div>
            <Button size="sm" variant="primary" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportData}>
              {exportPath ? 'Exported' : 'Export JSON'}
            </Button>
          </div>

          <div className="py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-neutral-950 dark:text-white">Clear Household Records</p>
              <p className="text-[11px] text-neutral-500">Remove sample or existing transactions and start fresh</p>
            </div>
            <Button size="sm" variant="ghost" onClick={handleResetData}>
              Reset Data
            </Button>
          </div>

          <div className="py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-neutral-950 dark:text-white">Session</p>
              <p className="text-[11px] text-neutral-500">Sign out of your Gruhastha account</p>
            </div>
            <Button size="sm" variant="ghost" icon={<LogOut className="w-3.5 h-3.5" />} onClick={logout}>
              Sign Out
            </Button>
          </div>
        </div>
      </section>

      {/* Footer Credits */}
      <footer className="pt-4 pb-6 text-center text-[11px] text-neutral-500 space-y-1">
        <p className="font-medium text-neutral-600 dark:text-neutral-400">Version 1.0.1</p>
        <p>Made for India</p>
        <p>© Made by Sathwik Kunapuli</p>
      </footer>
    </div>
  );
};
