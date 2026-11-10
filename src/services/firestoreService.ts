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

function withTimeout<T>(promise: Promise<T>, ms = 10000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Operation timed out')), ms),
    ),
  ]);
}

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
    const snap = await withTimeout(getDoc(ref), 2000);
    if (snap.exists()) {
      const data = snap.data() as UserSettings;
      setLocalSettings(userId, data);
      return data;
    }
    return getLocalSettings(userId);
  } catch {
    return getLocalSettings(userId);
  }
}

export async function saveUserSettings(
  userId: string,
  settings: UserSettings,
): Promise<void> {
  setLocalSettings(userId, settings);

  if (!isFirebaseConfigured()) {
    return;
  }

  try {
    const ref = doc(db, 'users', userId, 'settings', 'profile');
    await withTimeout(setDoc(ref, settings), 2000);
  } catch {
    // Local storage is already updated as fallback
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
    const snap = await withTimeout(getDocs(q), 10000);
    const cloudList = snap.docs.map((d) => ({ id: d.id, ...d.data() } as LogbookEntry));

    // Two-way sync: Check if there are local entries saved during offline/timeout
    const local = getLocalEntries(userId);
    const unsynced = local.filter(
      (loc) => !cloudList.some((c) => c.id === loc.id || (c.date === loc.date && c.title === loc.title))
    );

    if (unsynced.length > 0) {
      for (const item of unsynced) {
        try {
          const { id: _id, ...rest } = item;
          const ref = await addDoc(ENTRIES_COL(userId), rest);
          cloudList.push({ ...item, id: ref.id });
        } catch {
          cloudList.push(item);
        }
      }
      cloudList.sort((a, b) => b.date.localeCompare(a.date));
    }

    if (cloudList.length > 0) {
      saveLocalEntries(userId, cloudList);
    }
    return cloudList;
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
    const snap = await withTimeout(getDoc(ref), 2000);
    if (!snap.exists()) {
      const entries = getLocalEntries(userId);
      return entries.find((e) => e.id === entryId) || null;
    }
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
    const docRef = await withTimeout(
      addDoc(ENTRIES_COL(userId), {
        ...entry,
        userId,
        createdAt: now,
        updatedAt: now,
      }),
      2000,
    );
    // Keep local cache in sync
    const created: LogbookEntry = {
      ...entry,
      id: docRef.id,
      userId,
      createdAt: now,
      updatedAt: now,
    };
    const entries = getLocalEntries(userId);
    entries.unshift(created);
    saveLocalEntries(userId, entries);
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

  // Always keep local storage updated immediately
  const entries = getLocalEntries(userId);
  const idx = entries.findIndex((e) => e.id === entryId);
  if (idx !== -1) {
    entries[idx] = { ...entries[idx], ...updates, updatedAt: now };
    saveLocalEntries(userId, entries);
  }

  if (!isFirebaseConfigured()) {
    return;
  }

  try {
    const ref = doc(db, 'users', userId, 'entries', entryId);
    await withTimeout(setDoc(ref, { ...updates, updatedAt: now }, { merge: true }), 2000);
  } catch {
    // Local copy was already updated
  }
}

export async function deleteEntry(
  userId: string,
  entryId: string,
): Promise<void> {
  const entries = getLocalEntries(userId).filter((e) => e.id !== entryId);
  saveLocalEntries(userId, entries);

  if (!isFirebaseConfigured()) {
    return;
  }

  try {
    const ref = doc(db, 'users', userId, 'entries', entryId);
    await withTimeout(deleteDoc(ref), 2000);
  } catch {
    // Local delete already completed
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
