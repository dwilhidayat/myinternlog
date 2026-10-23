import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateContent } from '../services/aiService';

describe('AI Writing Assistant Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('generates professional sentences from raw notes for requested sections (Test 7)', async () => {
    const mockResponse = {
      genActivities: 'I installed and configured the Playwright automated testing framework for end-to-end web testing.',
      genKnowledge: 'I learned element locator strategies and automated assertions for browser testing.',
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockResponse,
    });

    const result = await generateContent(
      {
        section: 'all',
        rawActivities: '- Installed Playwright\n- Practised login test',
        rawIssues: '',
        rawSolutions: '',
        rawKnowledge: '- Learned element locators',
        rawOutcomes: '',
        rawReflection: '',
        title: 'Playwright Setup',
        date: '2026-10-22',
        organisation: 'Perodua HQ Rawang',
        department: 'I-Dex',
      },
      'mock-token',
    );

    expect(result.genActivities).toContain('Playwright');
    expect(result.genKnowledge).toContain('locator');
  });

  it('ensures unpopulated raw notes remain completely blank without invented facts (Test 8)', async () => {
    // Only rawActivities provided. Issues, Solutions, Outcomes are empty.
    const mockResponse = {
      genActivities: 'I conducted database query tuning.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockResponse,
    });

    const result = await generateContent(
      {
        section: 'all',
        rawActivities: 'Tuned database queries',
        rawIssues: '',
        rawSolutions: '',
        rawKnowledge: '',
        rawOutcomes: '',
        rawReflection: '',
        title: 'DB Tuning',
        date: '2026-10-22',
        organisation: 'Perodua',
        department: 'I-Dex',
      },
      'mock-token',
    );

    expect(result.genActivities).toBeDefined();
    expect(result.genIssues).toBe('');
    expect(result.genSolutions).toBe('');
    expect(result.genOutcomes).toBe('');
  });

  it('regenerates a single section without modifying other sections (Test 10)', async () => {
    // Student requests regeneration of 'Knowledge' only
    const mockKnowledgeUpdate = {
      genKnowledge: 'I deepened my understanding of page object models in test automation.',
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockKnowledgeUpdate,
    });

    const result = await generateContent(
      {
        section: 'Knowledge',
        rawActivities: 'Installed Playwright',
        rawIssues: '',
        rawSolutions: '',
        rawKnowledge: 'Learned page object model',
        rawOutcomes: '',
        rawReflection: '',
        title: 'Testing',
        date: '2026-10-22',
        organisation: 'Perodua',
        department: 'I-Dex',
      },
      'mock-token',
    );

    expect(result.genKnowledge).toContain('page object models');
    // Other fields should not be touched
    expect(result.genActivities).toBeUndefined();
  });

  it('handles AI rate limits and quota errors with meaningful messages (Test 24)', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: 'Quota exceeded' }),
    });

    await expect(
      generateContent(
        {
          section: 'all',
          rawActivities: 'Testing quota error',
          rawIssues: '',
          rawSolutions: '',
          rawKnowledge: '',
          rawOutcomes: '',
          rawReflection: '',
          title: 'Quota Test',
          date: '2026-10-22',
          organisation: 'Perodua',
          department: 'I-Dex',
        },
        'mock-token',
      ),
    ).rejects.toThrow('quota limit');
  });

  it('handles AI temporary unavailability (503) gracefully (Test 24)', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ error: 'Service Unavailable' }),
    });

    await expect(
      generateContent(
        {
          section: 'all',
          rawActivities: 'Testing 503 error',
          rawIssues: '',
          rawSolutions: '',
          rawKnowledge: '',
          rawOutcomes: '',
          rawReflection: '',
          title: '503 Test',
          date: '2026-10-22',
          organisation: 'Perodua',
          department: 'I-Dex',
        },
        'mock-token',
      ),
    ).rejects.toThrow('temporarily unavailable');
  });
});
