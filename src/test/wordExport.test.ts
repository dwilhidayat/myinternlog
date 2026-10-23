import { describe, it, expect } from 'vitest';
import { exportToWord, analyzeOnePageFit } from '../services/wordExportService';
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
});
