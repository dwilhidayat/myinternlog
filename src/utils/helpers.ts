import { differenceInCalendarDays, parseISO } from 'date-fns';
import type { LogbookEntry } from '../types';

/**
 * Calculate the internship week number for a given date.
 * Week 1 = the week containing the internship start date.
 * Returns null if the date is before the internship start.
 */
export function getInternshipWeek(
  entryDate: string,
  startDate: string,
): number | null {
  try {
    const entry = parseISO(entryDate);
    const start = parseISO(startDate);
    const days = differenceInCalendarDays(entry, start);
    if (days < 0) return null;
    return Math.floor(days / 7) + 1;
  } catch {
    return null;
  }
}

/**
 * Format a date string YYYY-MM-DD to a human-readable form.
 */
export function formatDate(dateStr: string): string {
  try {
    const date = parseISO(dateStr);
    return date.toLocaleDateString('en-MY', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

/**
 * Get today's date as YYYY-MM-DD in local time.
 */
export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Generate a unique ID (uses crypto.randomUUID if available).
 */
export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * Truncate text to a given number of characters.
 */
export function truncate(text: string, maxLength: number): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '…';
}

/**
 * Compress an image file using canvas, returning a Blob.
 * Max dimension: 1920px. Quality: 0.82.
 */
export async function compressImage(file: File): Promise<Blob> {
  const MAX_DIM = 1920;
  const QUALITY = 0.82;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > MAX_DIM || height > MAX_DIM) {
        if (width > height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Image compression failed'));
        },
        'image/jpeg',
        QUALITY,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load failed'));
    };
    img.src = url;
  });
}

/**
 * Convert an image Blob (or buffer) to JPEG format if it is WebP,
 * because docx does not support webp images.
 */
export async function convertWebpToJpeg(data: Uint8Array): Promise<Uint8Array> {
  return new Promise((resolve) => {
    const blob = new Blob([data as unknown as BlobPart], { type: 'image/webp' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(data);
        return;
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(async (outBlob) => {
        if (!outBlob) {
          resolve(data);
          return;
        }
        const buf = await outBlob.arrayBuffer();
        resolve(new Uint8Array(buf));
      }, 'image/jpeg', 0.9);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(data);
    };
    img.src = url;
  });
}

/**
 * Estimate word-count-based page usage for A4.
 * Rough heuristic: A4 page ≈ 450 words at 10.5pt body text with headers and margins.
 */
export function estimatePageCount(text: string, imageCount = 0): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // Each included image takes approx 25% of an A4 page
  const imagePageFraction = imageCount * 0.25;
  const textPageFraction = words / 450;
  return textPageFraction + imagePageFraction;
}

/**
 * Copy text to clipboard, returns true on success.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch {
    return false;
  }
}

/**
 * Trigger download of a Blob file in the browser without external libraries.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Export entries as CSV file.
 */
export function exportEntriesToCSV(entries: LogbookEntry[]): void {
  const headers = [
    'Date',
    'Title',
    'Category',
    'Status',
    'Activities Performed',
    'Issues Encountered',
    'Solutions Taken',
    'Knowledge Gained',
    'Outcomes',
    'Reflection',
  ];

  const escapeCSV = (str: string) => {
    if (!str) return '""';
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const rows = entries.map((e) => [
    e.date,
    escapeCSV(e.title),
    escapeCSV(e.category || ''),
    e.status,
    escapeCSV(e.genActivities || e.rawActivities || ''),
    escapeCSV(e.genIssues || e.rawIssues || ''),
    escapeCSV(e.genSolutions || e.rawSolutions || ''),
    escapeCSV(e.genKnowledge || e.rawKnowledge || ''),
    escapeCSV(e.genOutcomes || e.rawOutcomes || ''),
    escapeCSV(e.genReflection || e.rawReflection || ''),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const filename = `MyInternLog_Backup_${todayISO()}.csv`;
  downloadBlob(blob, filename);
}

/**
 * Export entries as structured JSON file.
 */
export function exportEntriesToJSON(entries: LogbookEntry[]): void {
  const data = JSON.stringify(entries, null, 2);
  const blob = new Blob([data], { type: 'application/json;charset=utf-8;' });
  const filename = `MyInternLog_Backup_${todayISO()}.json`;
  downloadBlob(blob, filename);
}
