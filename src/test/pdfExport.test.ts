import { describe, it, expect } from 'vitest';
import { exportToPdf, compileEntriesToPdf } from '../services/pdfExportService';
import type { LogbookEntry } from '../types';
import { DEFAULT_SETTINGS } from '../types';

function createMockEntry(overrides: Partial<LogbookEntry> = {}): LogbookEntry {
  return {
    id: 'entry-pdf-1',
    userId: 'user-abc',
    date: '2026-10-22',
    title: 'Automated Testing with Playwright',
    category: 'Quality Assurance',
    status: 'completed',
    rawActivities: 'Installed Playwright.\nPractised automated login testing.',
    rawIssues: '',
    rawSolutions: '',
    rawKnowledge: '',
    rawOutcomes: '',
    rawReflection: '',
    genActivities:
      'I installed and configured the Playwright automated testing framework. I developed and executed end-to-end tests for the web application login module.',
    genIssues: '',
    genSolutions: '',
    genKnowledge: 'Deepened understanding of browser context isolation and reliable locator strategies.',
    genOutcomes: '',
    genReflection: '',
    images: [],
    createdAt: '2026-10-22T10:00:00Z',
    updatedAt: '2026-10-22T10:00:00Z',
    ...overrides,
  };
}

describe('PDF Export Service (Word-Matched Layout)', () => {
  it('exports a single entry as an A4 PDF with Word-matching filename convention', async () => {
    const entry = createMockEntry();
    const result = await exportToPdf(entry, DEFAULT_SETTINGS);

    expect(result.success).toBe(true);
    expect(result.filename).toContain('Internship_Logbook_2026-10-22');
    expect(result.filename).toMatch(/\.pdf$/);
    expect(result.warning).toBeUndefined();
  });

  it('compiles multiple entries into a multi-page PDF dossier with cover page and 1 page per entry', async () => {
    const e1 = createMockEntry({ id: 'e1', date: '2026-10-20', title: 'Day 1 Tasks' });
    const e2 = createMockEntry({ id: 'e2', date: '2026-10-21', title: 'Day 2 Tasks' });
    const e3 = createMockEntry({ id: 'e3', date: '2026-10-22', title: 'Day 3 Tasks' });

    const result = await compileEntriesToPdf([e1, e2, e3], DEFAULT_SETTINGS, {
      scope: 'all',
      includeCoverPage: true,
      studentName: 'Ahmad Trainee',
    });

    expect(result.success).toBe(true);
    expect(result.totalEntries).toBe(3);
    expect(result.totalEstimatedPages).toBe(4); // 1 cover page + 3 entry pages
    expect(result.filename).toBe('Internship_Dossier_All_Entries.pdf');
  });

  it('compiles a specific month without cover page to exact page count', async () => {
    const oct1 = createMockEntry({ id: 'e1', date: '2026-10-15', title: 'October 1' });
    const oct2 = createMockEntry({ id: 'e2', date: '2026-10-18', title: 'October 2' });
    const nov1 = createMockEntry({ id: 'e3', date: '2026-11-02', title: 'November 1' });

    const result = await compileEntriesToPdf([oct1, oct2, nov1], DEFAULT_SETTINGS, {
      scope: 'month',
      targetMonth: '2026-10',
      includeCoverPage: false,
    });

    expect(result.success).toBe(true);
    expect(result.totalEntries).toBe(2);
    expect(result.totalEstimatedPages).toBe(2);
    expect(result.filename).toBe('Internship_Dossier_Month_2026-10.pdf');
  });

  it('throws a clear error when no entries match the selected scope', async () => {
    const entry = createMockEntry({ date: '2026-10-22' });

    await expect(
      compileEntriesToPdf([entry], DEFAULT_SETTINGS, {
        scope: 'month',
        targetMonth: '2026-12',
      }),
    ).rejects.toThrow('No logbook entries match your selected compilation criteria.');
  });
});
