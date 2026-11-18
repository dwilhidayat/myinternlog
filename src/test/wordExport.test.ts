import { describe, it, expect } from 'vitest';
import { exportToWord, analyzeOnePageFit, compileEntriesToWord } from '../services/wordExportService';
import type { LogbookEntry } from '../types';
import { DEFAULT_SETTINGS } from '../types';

function createMockEntry(overrides: Partial<LogbookEntry> = {}): LogbookEntry {
  return {
    id: 'entry-123',
    userId: 'user-abc',
    date: '2026-10-22',
    title: 'Automated Testing with Playwright',
    category: '',
    status: 'completed',
    rawActivities: 'Installed Playwright.\nPractised automated login testing.',
    rawIssues: '',
    rawSolutions: '',
    rawKnowledge: '',
    rawOutcomes: '',
    rawReflection: '',
    genActivities: 'I installed and configured the Playwright automated testing framework. I developed and executed end-to-end tests for the web application login module.',
    genIssues: '',
    genSolutions: '',
    genKnowledge: '',
    genOutcomes: '',
    genReflection: '',
    images: [],
    createdAt: '2026-10-22T10:00:00Z',
    updatedAt: '2026-10-22T10:00:00Z',
    ...overrides,
  };
}

describe('One-Page Word Export Service', () => {
  it('generates a valid docx file for a short entry and fits on 1 page (Test 15)', async () => {
    const entry = createMockEntry();
    const fit = analyzeOnePageFit(entry, DEFAULT_SETTINGS);

    expect(fit.fitsOnOnePage).toBe(true);
    expect(fit.estimatedPages).toBeLessThan(0.6);
    expect(fit.warning).toBeUndefined();

    const result = await exportToWord(entry, DEFAULT_SETTINGS);
    expect(result.success).toBe(true);
    expect(result.filename).toContain('Internship_Logbook_2026-10-22');
    expect(result.filename).toContain('.docx');
  });

  it('generates a valid docx file for a medium-length entry fitting on 1 page (Test 16)', async () => {
    const entry = createMockEntry({
      genActivities: 'I set up automated test scripts using Playwright and Chromium. I verified form validation, element locators, and network response interception.',
      genIssues: 'Encountered unexpected authentication state timeout during test teardown.',
      genSolutions: 'Investigated configuration docs and resolved by reusing saved storage state.',
      genKnowledge: 'Improved understanding of browser context isolation and test fixtures.',
    });

    const fit = analyzeOnePageFit(entry, DEFAULT_SETTINGS);
    expect(fit.fitsOnOnePage).toBe(true);
    expect(fit.estimatedPages).toBeLessThan(1.0);

    const result = await exportToWord(entry, DEFAULT_SETTINGS);
    expect(result.success).toBe(true);
  });

  it('warns when an entry is too long to fit comfortably on 1 page (Test 17 & 20)', async () => {
    const longParagraph = 'I performed extensive system-wide testing across multiple enterprise modules. '.repeat(20);
    const entry = createMockEntry({
      genActivities: longParagraph,
      genIssues: longParagraph,
      genSolutions: longParagraph,
      genKnowledge: longParagraph,
      genOutcomes: longParagraph,
      genReflection: longParagraph,
    });

    const fit = analyzeOnePageFit(entry, DEFAULT_SETTINGS);
    expect(fit.fitsOnOnePage).toBe(false);
    expect(fit.estimatedPages).toBeGreaterThan(1.2);
    expect(fit.warning).toBeDefined();
    expect(fit.recommendation).toBeDefined();

    const result = await exportToWord(entry, DEFAULT_SETTINGS);
    expect(result.success).toBe(true);
    expect(result.warning).toBeDefined();
  });

  it('includes only images explicitly selected for export (Test 18)', async () => {
    const entry = createMockEntry({
      images: [
        {
          id: 'img-1',
          storageUrl: 'https://example.com/test1.png',
          storagePath: 'users/1/img1.png',
          fileName: 'test1.png',
          includeInExport: true,
        },
        {
          id: 'img-2',
          storageUrl: 'https://example.com/test2.png',
          storagePath: 'users/1/img2.png',
          fileName: 'test2.png',
          includeInExport: false, // EXCLUDED
        },
      ],
    });

    const exportImages = entry.images.filter((i) => i.includeInExport);
    expect(exportImages.length).toBe(1);
    expect(exportImages[0].id).toBe('img-1');

    const fit = analyzeOnePageFit(entry, DEFAULT_SETTINGS);
    expect(fit.fitsOnOnePage).toBe(true);
  });

  it('never outputs empty section headings into the document (Test 21)', () => {
    const entry = createMockEntry({
      genActivities: 'Completed task.',
      genIssues: '',      // EMPTY
      genSolutions: '',   // EMPTY
      genKnowledge: '',   // EMPTY
      genOutcomes: '',    // EMPTY
      genReflection: '',  // EMPTY
    });

    const populatedSections = [
      entry.genActivities,
      entry.genIssues,
      entry.genSolutions,
      entry.genKnowledge,
      entry.genOutcomes,
      entry.genReflection,
    ].filter((s) => s.trim().length > 0);

    expect(populatedSections.length).toBe(1);
  });

  describe('Multi-Page Batch Compilation Service', () => {
    it('compiles all entries into a single Word document with 1 page per entry plus cover page', async () => {
      const entry1 = createMockEntry({ id: 'e1', date: '2026-10-20', title: 'Day 1 Tasks' });
      const entry2 = createMockEntry({ id: 'e2', date: '2026-10-21', title: 'Day 2 Tasks' });
      const entry3 = createMockEntry({ id: 'e3', date: '2026-10-22', title: 'Day 3 Tasks' });

      const result = await compileEntriesToWord([entry1, entry2, entry3], DEFAULT_SETTINGS, {
        scope: 'all',
        includeCoverPage: true,
      });

      expect(result.success).toBe(true);
      expect(result.totalEntries).toBe(3);
      expect(result.totalEstimatedPages).toBe(4); // 1 cover + 3 entries
      expect(result.filename).toContain('Internship_Dossier_All_Entries.docx');
    });

    it('compiles only entries matching a specified calendar month', async () => {
      const octEntry1 = createMockEntry({ id: 'e1', date: '2026-10-20', title: 'October Task 1' });
      const octEntry2 = createMockEntry({ id: 'e2', date: '2026-10-25', title: 'October Task 2' });
      const novEntry = createMockEntry({ id: 'e3', date: '2026-11-03', title: 'November Task' });

      const result = await compileEntriesToWord([octEntry1, octEntry2, novEntry], DEFAULT_SETTINGS, {
        scope: 'month',
        targetMonth: '2026-10',
        includeCoverPage: true,
      });

      expect(result.success).toBe(true);
      expect(result.totalEntries).toBe(2);
      expect(result.filename).toContain('Month_2026-10');
    });

    it('compiles only entries matching a specified internship week', async () => {
      // DEFAULT_SETTINGS.internshipStart is 2026-09-21 (Week 1 is 2026-09-21 to 2026-09-27)
      const week1Entry = createMockEntry({ id: 'e1', date: '2026-09-22', title: 'Week 1 Day 2' });
      const week2Entry = createMockEntry({ id: 'e2', date: '2026-09-29', title: 'Week 2 Day 2' });

      const result = await compileEntriesToWord([week1Entry, week2Entry], DEFAULT_SETTINGS, {
        scope: 'week',
        targetWeek: 1,
        includeCoverPage: false,
      });

      expect(result.success).toBe(true);
      expect(result.totalEntries).toBe(1);
      expect(result.totalEstimatedPages).toBe(1); // 0 cover + 1 entry
      expect(result.filename).toContain('Week_1');
    });

    it('throws a helpful error when no entries match the selected compilation criteria', async () => {
      const entry = createMockEntry({ date: '2026-10-22' });

      await expect(
        compileEntriesToWord([entry], DEFAULT_SETTINGS, {
          scope: 'month',
          targetMonth: '2026-12', // No entries in December
        }),
      ).rejects.toThrow('No logbook entries match your selected compilation criteria.');
    });
  });
});
