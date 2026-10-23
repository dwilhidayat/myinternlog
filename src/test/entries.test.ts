import { describe, it, expect, beforeEach } from 'vitest';
import {
  createEntry,
  fetchEntry,
  fetchEntries,
  updateEntry,
  deleteEntry,
  duplicateEntry,
} from '../services/firestoreService';
import { validateImageFile } from '../services/storageService';
import type { LogbookEntry } from '../types';

describe('Logbook Entries Workflow', () => {
  const userId = 'test-user-456';

  beforeEach(() => {
    localStorage.clear();
  });

  it('creates a daily entry using short bullet points without images (Test 1 & 2)', async () => {
    const entryData: Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'> = {
      userId,
      date: '2026-10-22',
      title: 'Automated Login Testing',
      category: '',
      status: 'completed',
      rawActivities: '- Installed Playwright\n- Tested login form\n- Checked error banners',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: 'I installed the Playwright test suite and performed automated verification of user login workflows and error states.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    };

    const entryId = await createEntry(userId, entryData);
    expect(entryId).toBeDefined();

    const fetched = await fetchEntry(userId, entryId);
    expect(fetched).not.toBeNull();
    expect(fetched?.title).toBe('Automated Login Testing');
    expect(fetched?.images.length).toBe(0);
    expect(fetched?.rawActivities).toContain('Installed Playwright');
  });

  it('validates image uploads and enforces allowed types and size limits (Test 3)', () => {
    const validJpg = new File(['fake data'], 'photo.jpg', { type: 'image/jpeg' });
    const validPng = new File(['fake data'], 'screenshot.png', { type: 'image/png' });
    const validWebp = new File(['fake data'], 'diagram.webp', { type: 'image/webp' });
    const invalidPdf = new File(['fake data'], 'doc.pdf', { type: 'application/pdf' });

    expect(validateImageFile(validJpg)).toBeNull();
    expect(validateImageFile(validPng)).toBeNull();
    expect(validateImageFile(validWebp)).toBeNull();
    expect(validateImageFile(invalidPdf)).toContain('not a supported image type');
  });

  it('supports leaving optional sections and category blank (Test 4 & 5)', async () => {
    const entryData: Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'> = {
      userId,
      date: '2026-10-23',
      title: 'Standup and Code Review',
      category: '', // BLANK CATEGORY
      status: 'completed',
      rawActivities: 'Attended morning standup.',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: 'I attended the morning digital excellence standup meeting and reviewed team pull requests.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    };

    const id = await createEntry(userId, entryData);
    const entry = await fetchEntry(userId, id);

    expect(entry?.category).toBe('');
    expect(entry?.genIssues).toBe('');
    expect(entry?.genSolutions).toBe('');
    expect(entry?.genKnowledge).toBe('');
  });

  it('supports entering a custom category (Test 6)', async () => {
    const entryData: Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'> = {
      userId,
      date: '2026-10-24',
      title: 'Database Schema Optimization',
      category: 'Cloud Engineering & Performance', // CUSTOM CATEGORY
      status: 'completed',
      rawActivities: 'Optimized query indexes.',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: 'I analyzed and optimized database query indexes to enhance overall application throughput.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    };

    const id = await createEntry(userId, entryData);
    const entry = await fetchEntry(userId, id);
    expect(entry?.category).toBe('Cloud Engineering & Performance');
  });

  it('saves an incomplete draft and allows reopening and continuing later (Test 11 & 12)', async () => {
    // 1. Save initial draft without title or full content
    const draftData: Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'> = {
      userId,
      date: '2026-10-25',
      title: '', // Drafts can be saved without title
      category: '',
      status: 'draft',
      rawActivities: 'Started exploratory testing on API endpoints',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: '',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    };

    const draftId = await createEntry(userId, draftData);
    const loadedDraft = await fetchEntry(userId, draftId);
    expect(loadedDraft?.status).toBe('draft');
    expect(loadedDraft?.rawActivities).toContain('exploratory testing');

    // 2. Continue editing and complete the entry
    await updateEntry(userId, draftId, {
      title: 'API Exploratory Testing Completed',
      status: 'completed',
      genActivities: 'I conducted comprehensive exploratory testing across the backend REST API endpoints.',
    });

    const completed = await fetchEntry(userId, draftId);
    expect(completed?.status).toBe('completed');
    expect(completed?.title).toBe('API Exploratory Testing Completed');
  });

  it('duplicates an entry with a unique ID (Requirement 8)', async () => {
    const originalId = await createEntry(userId, {
      userId,
      date: '2026-10-26',
      title: 'Weekly Sprint Retrospective',
      category: 'Agile Ceremonies',
      status: 'completed',
      rawActivities: 'Participated in sprint retro.',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: 'I participated in the team retrospective to identify workflow improvements.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    });

    const duplicateId = await duplicateEntry(userId, originalId);
    expect(duplicateId).not.toBe(originalId);

    const dup = await fetchEntry(userId, duplicateId);
    expect(dup?.id).toBe(duplicateId);
    expect(dup?.title).toBe('Weekly Sprint Retrospective (copy)');
    expect(dup?.category).toBe('Agile Ceremonies');
  });

  it('searches and filters entries accurately (Test 14)', async () => {
    await createEntry(userId, {
      userId,
      date: '2026-10-10',
      title: 'Docker Container Setup',
      category: 'DevOps',
      status: 'completed',
      rawActivities: 'Configured docker-compose',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: 'I configured docker-compose files for multi-container development.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    });

    await createEntry(userId, {
      userId,
      date: '2026-10-12',
      title: 'React State Management',
      category: 'Frontend',
      status: 'completed',
      rawActivities: 'Refactored context API',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: 'I improved state management efficiency across dashboard components.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    });

    const all = await fetchEntries(userId);
    expect(all.length).toBe(2);

    // Filter by query "Docker"
    const searchDocker = all.filter((e) =>
      e.title.toLowerCase().includes('docker') || e.rawActivities.toLowerCase().includes('docker'),
    );
    expect(searchDocker.length).toBe(1);
    expect(searchDocker[0].title).toBe('Docker Container Setup');

    // Filter by category "Frontend"
    const filterFrontend = all.filter((e) => e.category === 'Frontend');
    expect(filterFrontend.length).toBe(1);
    expect(filterFrontend[0].title).toBe('React State Management');
  });

  it('permanently deletes an entry upon confirmation (Requirement 8)', async () => {
    const id = await createEntry(userId, {
      userId,
      date: '2026-10-15',
      title: 'Temporary Scratch Entry',
      category: 'Scratch',
      status: 'draft',
      rawActivities: 'To be removed',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: '',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    });

    const beforeDelete = await fetchEntry(userId, id);
    expect(beforeDelete).not.toBeNull();

    await deleteEntry(userId, id);

    const afterDelete = await fetchEntry(userId, id);
    expect(afterDelete).toBeNull();
  });
});
