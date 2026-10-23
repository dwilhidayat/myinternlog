import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isFirebaseConfigured } from '../config/firebase';
import type { LogbookEntry, UserSettings } from '../types';
import { DEFAULT_SETTINGS } from '../types';
import { generateId } from '../utils/helpers';

// ─── LOCAL STORAGE FALLBACK HELPERS ─────────────────────────────────────────

function getLocalSettings(userId: string): UserSettings {
  const raw = localStorage.getItem(`myinternlog_settings_${userId}`);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return JSON.parse(raw);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function setLocalSettings(userId: string, settings: UserSettings): void {
  localStorage.setItem(`myinternlog_settings_${userId}`, JSON.stringify(settings));
}

function getLocalEntries(userId: string): LogbookEntry[] {
  const raw = localStorage.getItem(`myinternlog_entries_${userId}`);
  if (!raw) return [];
  try {
    const list: LogbookEntry[] = JSON.parse(raw);
    return list.sort((a, b) => b.date.localeCompare(a.date));
  } catch {
    return [];
  }
}

function saveLocalEntries(userId: string, entries: LogbookEntry[]): void {
  localStorage.setItem(`myinternlog_entries_${userId}`, JSON.stringify(entries));
}

// ─── USER SETTINGS ──────────────────────────────────────────────────────────

export async function fetchUserSettings(userId: string): Promise<UserSettings> {
  if (!isFirebaseConfigured()) {
    return getLocalSettings(userId);
  }

  try {
    const ref = doc(db, 'users', userId, 'settings', 'profile');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserSettings;
    }
    return { ...DEFAULT_SETTINGS };
  } catch {
    return getLocalSettings(userId);
  }
}

export async function saveUserSettings(
  userId: string,
  settings: UserSettings,
): Promise<void> {
  if (!isFirebaseConfigured()) {
    setLocalSettings(userId, settings);
    return;
  }

  try {
    const ref = doc(db, 'users', userId, 'settings', 'profile');
    await setDoc(ref, settings);
  } catch {
    setLocalSettings(userId, settings);
  }
}

// ─── LOGBOOK ENTRIES ─────────────────────────────────────────────────────────

const ENTRIES_COL = (userId: string) =>
  collection(db, 'users', userId, 'entries');

export async function fetchEntries(userId: string): Promise<LogbookEntry[]> {
  if (!isFirebaseConfigured()) {
    return getLocalEntries(userId);
  }

  try {
    const q = query(ENTRIES_COL(userId), orderBy('date', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as LogbookEntry));
  } catch {
    return getLocalEntries(userId);
  }
}

export async function fetchEntry(
  userId: string,
  entryId: string,
): Promise<LogbookEntry | null> {
  if (!isFirebaseConfigured()) {
    const entries = getLocalEntries(userId);
    return entries.find((e) => e.id === entryId) || null;
  }

  try {
    const ref = doc(db, 'users', userId, 'entries', entryId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as LogbookEntry;
  } catch {
    const entries = getLocalEntries(userId);
    return entries.find((e) => e.id === entryId) || null;
  }
}

export async function createEntry(
  userId: string,
  entry: Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const now = new Date().toISOString();

  if (!isFirebaseConfigured()) {
    const newId = generateId();
    const newEntry: LogbookEntry = {
      ...entry,
      id: newId,
      userId,
      createdAt: now,
      updatedAt: now,
    };
    const entries = getLocalEntries(userId);
    entries.unshift(newEntry);
    saveLocalEntries(userId, entries);
    return newId;
  }

  try {
    const docRef = await addDoc(ENTRIES_COL(userId), {
      ...entry,
      userId,
      createdAt: now,
      updatedAt: now,
    });
    return docRef.id;
  } catch {
    // Fallback if network or auth error
    const newId = generateId();
    const newEntry: LogbookEntry = {
      ...entry,
      id: newId,
      userId,
      createdAt: now,
      updatedAt: now,
    };
    const entries = getLocalEntries(userId);
    entries.unshift(newEntry);
    saveLocalEntries(userId, entries);
    return newId;
  }
}

export async function updateEntry(
  userId: string,
  entryId: string,
  updates: Partial<LogbookEntry>,
): Promise<void> {
  const now = new Date().toISOString();

  if (!isFirebaseConfigured()) {
    const entries = getLocalEntries(userId);
    const idx = entries.findIndex((e) => e.id === entryId);
    if (idx !== -1) {
      entries[idx] = { ...entries[idx], ...updates, updatedAt: now };
      saveLocalEntries(userId, entries);
    }
    return;
  }

  try {
    const ref = doc(db, 'users', userId, 'entries', entryId);
    await setDoc(ref, { ...updates, updatedAt: now }, { merge: true });
  } catch {
    const entries = getLocalEntries(userId);
    const idx = entries.findIndex((e) => e.id === entryId);
    if (idx !== -1) {
      entries[idx] = { ...entries[idx], ...updates, updatedAt: now };
      saveLocalEntries(userId, entries);
    }
  }
}

export async function deleteEntry(
  userId: string,
  entryId: string,
): Promise<void> {
  if (!isFirebaseConfigured()) {
    const entries = getLocalEntries(userId).filter((e) => e.id !== entryId);
    saveLocalEntries(userId, entries);
    return;
  }

  try {
    const ref = doc(db, 'users', userId, 'entries', entryId);
    await deleteDoc(ref);
  } catch {
    const entries = getLocalEntries(userId).filter((e) => e.id !== entryId);
    saveLocalEntries(userId, entries);
  }
}

export async function duplicateEntry(
  userId: string,
  entryId: string,
): Promise<string> {
  const original = await fetchEntry(userId, entryId);
  if (!original) throw new Error('Entry not found');
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = original;
  return createEntry(userId, { ...rest, title: `${rest.title} (copy)` });
}
