import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { createLiquidGlass, LiquidGlassController } from '../../utils/liquidGlass';

interface VisitorWelcomeViewProps {
  onSuccess: () => void;
}

export const VisitorWelcomeView: React.FC<VisitorWelcomeViewProps> = ({ onSuccess }) => {
  const { register, login } = useAuth();
  const { isDarkMode, isExtraDark, setTheme } = useTheme();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login Form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotConfirmPass, setForgotConfirmPass] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  // Register Form
  const [fullName, setFullName] = useState('');
  const [householdName, setHouseholdName] = useState('');
  const [city, setCity] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const glassAreaRef = useRef<HTMLDivElement>(null);
  const glassCtrlRef = useRef<LiquidGlassController | null>(null);

  useEffect(() => {
    if (!glassAreaRef.current) return;
    if (!isDarkMode) {
      glassCtrlRef.current = null;
      return;
    }
    const ctrl = createLiquidGlass(glassAreaRef.current, {
      isDark: true,
      isExtraDark,
      showGrid: false,
      rimWidth: 38,
      bend: 1.4,
      dispersion: 0.22,
      zoom: 1.06,
      highlight: 0.9,
    });
    glassCtrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      glassCtrlRef.current = null;
    };
  }, [isDarkMode, isExtraDark]);

  useEffect(() => {
    glassCtrlRef.current?.refresh();
  }, [mode, showForgot]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;

    try {
      setLoading(true);
      setError('');
      await login(loginEmail, loginPassword);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !regEmail || !regPassword) return;

    try {
      setLoading(true);
      setError('');
      await register({
        full_name: fullName,
        email: regEmail,
        password: regPassword,
        household_name: householdName.trim() || undefined,
      } as any);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const isDark = isDarkMode;

  return (
    <div
      ref={glassAreaRef}
      style={{ position: 'relative', isolation: 'isolate' }}
      className={`min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden select-none transition-colors duration-300 ${
        isDark ? 'bg-transparent text-[#F3F3F4]' : 'bg-neutral-50 text-black'
      }`}
    >
      {/* Subtle Ambient Light Orbs in Dark Mode so WebGL2 Liquid Glass refracts real contrast */}
      {isDark && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[320px] rounded-full bg-white/[0.045] blur-[110px]" />
          <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-[480px] h-[260px] rounded-full bg-slate-300/[0.04] blur-[100px]" />
        </div>
      )}

      {/* Main Centered Liquid Glass Container */}
      <div className="w-full max-w-[460px] relative z-10 my-auto">
        {/* Brand Name on top of the login page with glowing green dot */}
        <div className="mb-6 text-center flex items-center justify-center">
          <h1 className="inline-flex items-baseline text-3xl sm:text-4xl font-black tracking-tight text-neutral-900 dark:text-white transition-colors duration-200">
            <span>Gruhastha</span>
            <span
              className={`w-1.5 h-1.5 sm:w-2 sm:h-2 ml-1 rounded-full inline-block align-baseline transition-all duration-300 ${
                isDark
                  ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.95)] ring-1 ring-emerald-400/40'
                  : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)] ring-1 ring-emerald-500/30'
              }`}
            />
          </h1>
        </div>

        {/* Login / Register Card (transparent in dark mode so WebGL2 liquid glass shines through buttons) */}
        <div
          className="rounded-[32px] p-7 sm:p-9 bg-white/95 dark:bg-transparent border border-neutral-200/90 dark:border-[#25262D] transition-all duration-300"
        >
          
          {/* Segmented Control Pill - Clean Monochrome (transparent in dark mode for WebGL2 glass) */}
          <div className="flex items-center p-1.5 rounded-full bg-neutral-100 dark:bg-transparent border border-neutral-200 dark:border-[#25262D] mb-8 transition-colors gap-1.5">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-2.5 px-4 text-xs sm:text-sm font-semibold rounded-full transition-all duration-200 text-center whitespace-nowrap shadow-none ${
                mode === 'login'
                  ? 'bg-black text-white dark:bg-white dark:text-black font-bold'
                  : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); setShowForgot(false); }}
              className={`flex-1 py-2.5 px-4 text-xs sm:text-sm font-semibold rounded-full transition-all duration-200 text-center whitespace-nowrap shadow-none ${
                mode === 'register'
                  ? 'bg-black text-white dark:bg-white dark:text-black font-bold'
                  : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              Create New Household
            </button>
          </div>

          {/* Heading */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {mode === 'login' ? 'Sign In' : 'Create Household'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1.5 font-normal">
              {mode === 'login'
                ? 'Access your household records and management workspace'
                : 'Set up your private household management workspace'}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-neutral-100 dark:bg-white/[0.08] border border-neutral-300 dark:border-white/20 text-xs text-neutral-800 dark:text-neutral-200 font-medium">
              {error}
            </div>
          )}

          {/* Forms */}
          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 block mb-2 px-1">
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  placeholder="Enter username"
                  required
                  className="w-full bg-neutral-100 hover:bg-neutral-200/60 focus:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.09] dark:focus:bg-white/[0.12] backdrop-blur-xl text-black dark:text-white rounded-2xl px-5 py-3.5 text-sm font-medium placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white/40 border border-neutral-200 dark:border-white/10 focus:border-black dark:focus:border-white/40 transition-all leading-normal"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 block mb-2 px-1">
                  PASSWORD
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full bg-neutral-100 hover:bg-neutral-200/60 focus:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.09] dark:focus:bg-white/[0.12] backdrop-blur-xl text-black dark:text-white rounded-2xl px-5 py-3.5 text-sm font-medium placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white/40 border border-neutral-200 dark:border-white/10 focus:border-black dark:focus:border-white/40 transition-all leading-normal"
                />
                <div className="flex justify-end mt-1.5 px-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgot(prev => !prev);
                      setForgotEmail(loginEmail);
                      setForgotMsg('');
                      setError('');
                    }}
                    className="text-[11px] font-medium text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-colors"
                  >
                    {showForgot ? 'Back to Sign In' : 'Forgot password?'}
                  </button>
                </div>
              </div>

              {showForgot ? (
                <div className="p-4 rounded-2xl border border-neutral-200 dark:border-[#25262D] bg-neutral-50/80 dark:bg-transparent space-y-3">
                  <p className="text-xs font-semibold text-neutral-900 dark:text-white">Reset Password</p>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    placeholder="Enter account email"
                    className="w-full bg-white dark:bg-white/[0.06] text-black dark:text-white rounded-xl px-3.5 py-2.5 text-xs border border-neutral-200 dark:border-white/10 focus:outline-none"
                  />
                  <input
                    type="password"
                    value={forgotNewPass}
                    onChange={e => setForgotNewPass(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full bg-white dark:bg-white/[0.06] text-black dark:text-white rounded-xl px-3.5 py-2.5 text-xs border border-neutral-200 dark:border-white/10 focus:outline-none"
                  />
                  <input
                    type="password"
                    value={forgotConfirmPass}
                    onChange={e => setForgotConfirmPass(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full bg-white dark:bg-white/[0.06] text-black dark:text-white rounded-xl px-3.5 py-2.5 text-xs border border-neutral-200 dark:border-white/10 focus:outline-none"
                  />
                  {forgotMsg && <p className="text-xs text-emerald-600 dark:text-emerald-400">{forgotMsg}</p>}
                  <button
                    type="button"
                    data-glass={isDark ? '' : undefined}
                    disabled={loading}
                    onClick={async () => {
                      setError('');
                      setForgotMsg('');
                      if (!forgotEmail.trim()) {
                        setError('Please enter your account email');
                        return;
                      }
                      if (forgotNewPass !== forgotConfirmPass) {
                        setError('Passwords do not match');
                        return;
                      }
                      try {
                        setLoading(true);
                        const res = await api.forgotPassword(forgotEmail, forgotNewPass);
                        setForgotMsg(res.message);
                        setForgotNewPass('');
                        setForgotConfirmPass('');
                      } catch (err: any) {
                        setError(err.message || 'Password reset failed');
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="w-full py-2.5 rounded-full bg-black hover:bg-neutral-800 text-white dark:bg-white/[0.1] dark:hover:bg-white/[0.16] dark:text-white border border-black dark:border-white/15 text-xs font-semibold transition-all"
                  >
                    Reset Password
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  data-glass={isDark ? '' : undefined}
                  disabled={loading}
                  className="w-full mt-3 py-3.5 rounded-2xl bg-black hover:bg-neutral-800 text-white dark:bg-white/[0.08] dark:text-white active:scale-[0.99] font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70 border border-black dark:border-white/15"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <ArrowRight className="w-4 h-4" />
                      <span>Sign In</span>
                    </>
                  )}
                </button>
              )}
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 block mb-2 px-1">
                  FULL NAME
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="e.g. Sathya Kumar"
                  required
                  className="w-full bg-neutral-100 hover:bg-neutral-200/60 focus:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.09] dark:focus:bg-white/[0.12] backdrop-blur-xl text-black dark:text-white rounded-2xl px-5 py-3.5 text-sm font-medium placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white/40 border border-neutral-200 dark:border-white/10 focus:border-black dark:focus:border-white/40 transition-all leading-normal"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 block mb-2 px-1">
                  HOUSEHOLD NAME
                </label>
                <input
                  type="text"
                  value={householdName}
                  onChange={e => setHouseholdName(e.target.value)}
                  placeholder="e.g. Kumar Residence"
                  className="w-full bg-neutral-100 hover:bg-neutral-200/60 focus:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.09] dark:focus:bg-white/[0.12] backdrop-blur-xl text-black dark:text-white rounded-2xl px-5 py-3.5 text-sm font-medium placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white/40 border border-neutral-200 dark:border-white/10 focus:border-black dark:focus:border-white/40 transition-all leading-normal"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 block mb-2 px-1">
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  placeholder="Enter email"
                  required
                  className="w-full bg-neutral-100 hover:bg-neutral-200/60 focus:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.09] dark:focus:bg-white/[0.12] backdrop-blur-xl text-black dark:text-white rounded-2xl px-5 py-3.5 text-sm font-medium placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white/40 border border-neutral-200 dark:border-white/10 focus:border-black dark:focus:border-white/40 transition-all leading-normal"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 block mb-2 px-1">
                  PASSWORD
                </label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full bg-neutral-100 hover:bg-neutral-200/60 focus:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.09] dark:focus:bg-white/[0.12] backdrop-blur-xl text-black dark:text-white rounded-2xl px-5 py-3.5 text-sm font-medium placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white/40 border border-neutral-200 dark:border-white/10 focus:border-black dark:focus:border-white/40 transition-all leading-normal"
                />
              </div>

              <button
                type="submit"
                data-glass={isDark ? '' : undefined}
                disabled={loading}
                className="w-full mt-3 py-3.5 rounded-2xl bg-black hover:bg-neutral-800 text-white dark:bg-white/[0.08] dark:text-white active:scale-[0.99] font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70 border border-black dark:border-white/15"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <ArrowRight className="w-4 h-4" />
                    <span>Get Started</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Light/Dark Mode Toggle */}
      <div className="relative z-10 mt-6 mb-2 flex flex-col items-center justify-center gap-3">
        <div
          className="flex items-center gap-1 p-1 rounded-full bg-white/80 dark:bg-transparent border border-neutral-300/70 dark:border-[#25262D] transition-colors"
        >
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              !isDark
                ? 'bg-black text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Light</span>
          </button>
          <button
            type="button"
            data-glass=""
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              isDark
                ? 'bg-white/15 text-white font-bold'
                : 'text-neutral-600 hover:text-black'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark</span>
          </button>
        </div>
      </div>
    </div>
  );
};
