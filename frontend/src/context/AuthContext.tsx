import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (data: { email: string; password: string; full_name: string; household_name?: string; phone?: string }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateProfile: (data: { full_name?: string; phone?: string; avatar_url?: string }) => Promise<void>;
  completeOnboarding: (data: {
    household_name?: string;
    currency: string;
    timezone: string;
    selected_bill_categories: string[];
    monthly_tracking_enabled: boolean;
    bill_reminders_enabled: boolean;
    autopay_tracking_enabled: boolean;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadInitialUser = async () => {
    localStorage.removeItem('gruhastha_token');
    localStorage.removeItem('grihastha_token');
    setUser(null);
    setLoading(false);
  };

  useEffect(() => {
    loadInitialUser();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.login(email, pass);
    localStorage.setItem('gruhastha_token', res.access_token);
    setUser(res.user);
  };

  const register = async (data: { email: string; password: string; full_name: string; household_name?: string; phone?: string }) => {
    const res = await api.register(data);
    localStorage.setItem('gruhastha_token', res.access_token);
    setUser(res.user);
  };

  const logout = () => {
    localStorage.removeItem('gruhastha_token');
    localStorage.removeItem('grihastha_token');
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const current = await api.getCurrentUser();
      setUser(current);
    } catch {
      logout();
    }
  };

  const updateProfile = async (data: { full_name?: string; phone?: string; avatar_url?: string }) => {
    const updated = await api.updateMe(data);
    setUser(updated);
  };

  const completeOnboarding = async (data: {
    household_name?: string;
    currency: string;
    timezone: string;
    selected_bill_categories: string[];
    monthly_tracking_enabled: boolean;
    bill_reminders_enabled: boolean;
    autopay_tracking_enabled: boolean;
  }) => {
    const updated = await api.completeOnboarding(data);
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        updateProfile,
        completeOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
