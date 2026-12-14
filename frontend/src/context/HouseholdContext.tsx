import React, { createContext, useContext, useEffect, useState } from 'react';
import { Household } from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

export interface HouseholdPreferences {
  selected_bill_categories?: string[];
  monthly_tracking_enabled?: boolean;
  bill_reminders_enabled?: boolean;
  autopay_tracking_enabled?: boolean;
}

interface HouseholdContextType {
  household: Household | null;
  loading: boolean;
  preferences: HouseholdPreferences;
  refreshHousehold: () => Promise<void>;
  updateSettings: (data: { name?: string; currency?: string; timezone?: string; preferences?: HouseholdPreferences }) => Promise<void>;
  resetCleanHousehold: () => Promise<void>;
}

const HouseholdContext = createContext<HouseholdContextType | undefined>(undefined);

export const HouseholdProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [household, setHousehold] = useState<Household | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchHousehold = async () => {
    if (!user) {
      setHousehold(null);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await api.getCurrentHousehold();
      setHousehold(data);
    } catch (err) {
      console.error('Failed to load household', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHousehold();
  }, [user]);

  let preferences: HouseholdPreferences = {};
  try {
    preferences = JSON.parse(household?.preferences_json || '{}');
  } catch {
    preferences = {};
  }

  const updateSettings = async (data: { name?: string; currency?: string; timezone?: string; preferences?: HouseholdPreferences }) => {
    if (!household) return;
    const updated = await api.updateHouseholdSettings(household.id, data);
    setHousehold(updated);
  };

  const resetCleanHousehold = async () => {
    if (!household) return;
    await api.resetCleanHousehold(household.id);
    await fetchHousehold();
  };

  return (
    <HouseholdContext.Provider
      value={{
        household,
        loading,
        preferences,
        refreshHousehold: fetchHousehold,
        updateSettings,
        resetCleanHousehold,
      }}
    >
      {children}
    </HouseholdContext.Provider>
  );
};

export const useHousehold = () => {
  const context = useContext(HouseholdContext);
  if (!context) throw new Error('useHousehold must be used within a HouseholdProvider');
  return context;
};
