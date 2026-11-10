import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import type { LogbookEntry, UserSettings } from '../types';
import { DEFAULT_SETTINGS } from '../types';
import {
  fetchEntries,
  fetchEntry,
  createEntry,
  updateEntry,
  deleteEntry,
  duplicateEntry,
  fetchUserSettings,
  saveUserSettings,
} from '../services/firestoreService';
import { setStoredGeminiApiKey } from '../services/aiService';

interface LogbookContextType {
  entries: LogbookEntry[];
  settings: UserSettings;
  loadingEntries: boolean;
  loadingSettings: boolean;
  refreshEntries: () => Promise<void>;
  getEntry: (id: string) => Promise<LogbookEntry | null>;
  addEntry: (entry: Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  editEntry: (id: string, updates: Partial<LogbookEntry>) => Promise<void>;
  removeEntry: (id: string) => Promise<void>;
  copyEntry: (id: string) => Promise<string>;
  updateSettings: (s: UserSettings) => Promise<void>;
}

const LogbookContext = createContext<LogbookContextType | null>(null);

export function LogbookProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LogbookEntry[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(false);

  const refreshEntries = useCallback(async () => {
    if (!user) return;
    setLoadingEntries(true);
    try {
      const data = await fetchEntries(user.uid);
      setEntries(data);
    } finally {
      setLoadingEntries(false);
    }
  }, [user]);

  const loadSettings = useCallback(async () => {
    if (!user) return;
    setLoadingSettings(true);
    try {
      const s = await fetchUserSettings(user.uid);
      setSettings(s);
      if (s.geminiApiKey) {
        setStoredGeminiApiKey(s.geminiApiKey);
      }
    } finally {
      setLoadingSettings(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      refreshEntries();
      loadSettings();
    } else {
      setEntries([]);
      setSettings(DEFAULT_SETTINGS);
    }
  }, [user, refreshEntries, loadSettings]);

  // Auto-sync whenever user returns or switches to this browser tab (e.g. on mobile phone)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && user) {
        refreshEntries();
      }
    };
    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    return () => {
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, [user, refreshEntries]);

  const getEntry = async (id: string): Promise<LogbookEntry | null> => {
    if (!user) return null;
    return fetchEntry(user.uid, id);
  };

  const addEntry = async (
    entry: Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<string> => {
    if (!user) throw new Error('Not authenticated');
    const id = await createEntry(user.uid, entry);
    await refreshEntries();
    return id;
  };

  const editEntry = async (id: string, updates: Partial<LogbookEntry>): Promise<void> => {
    if (!user) throw new Error('Not authenticated');
    await updateEntry(user.uid, id, updates);
    await refreshEntries();
  };

  const removeEntry = async (id: string): Promise<void> => {
    if (!user) throw new Error('Not authenticated');
    await deleteEntry(user.uid, id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const copyEntry = async (id: string): Promise<string> => {
    if (!user) throw new Error('Not authenticated');
    const newId = await duplicateEntry(user.uid, id);
    await refreshEntries();
    return newId;
  };

  const updateSettings = async (s: UserSettings): Promise<void> => {
    if (!user) throw new Error('Not authenticated');
    await saveUserSettings(user.uid, s);
    setSettings(s);
  };

  return (
    <LogbookContext.Provider
      value={{
        entries,
        settings,
        loadingEntries,
        loadingSettings,
        refreshEntries,
        getEntry,
        addEntry,
        editEntry,
        removeEntry,
        copyEntry,
        updateSettings,
      }}
    >
      {children}
    </LogbookContext.Provider>
  );
}

export function useLogbook(): LogbookContextType {
  const ctx = useContext(LogbookContext);
  if (!ctx) throw new Error('useLogbook must be used within LogbookProvider');
  return ctx;
}
