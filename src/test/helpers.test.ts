import { describe, it, expect } from 'vitest';
import {
  getInternshipWeek,
  formatDate,
  todayISO,
  truncate,
  estimatePageCount,
  generateId,
} from '../utils/helpers';
import { DEFAULT_SETTINGS } from '../types';

describe('Helper utilities', () => {
  it('correctly calculates internship week with 21 September 2026 as Week 1', () => {
    const start = DEFAULT_SETTINGS.internshipStart; // '2026-09-21'

    // Exactly on start date: Week 1
    expect(getInternshipWeek('2026-09-21', start)).toBe(1);

    // 6 days later: still Week 1
    expect(getInternshipWeek('2026-09-27', start)).toBe(1);

    // 7 days later (28 Sep 2026): Week 2
    expect(getInternshipWeek('2026-09-28', start)).toBe(2);

    // 22 Oct 2026: Day 31 -> Week 5
    expect(getInternshipWeek('2026-10-22', start)).toBe(5);

    // Date before internship starts: returns null
    expect(getInternshipWeek('2026-09-15', start)).toBeNull();
  });

  it('formats dates cleanly for university documentation', () => {
    const formatted = formatDate('2026-10-22');
    expect(formatted).toContain('2026');
    expect(formatted).toContain('October');
    expect(formatted).toContain('22');
  });

  it('returns valid today ISO date string format (YYYY-MM-DD)', () => {
    const today = todayISO();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('truncates text cleanly with ellipsis', () => {
    const text = 'Hello world this is a test text for truncation';
    expect(truncate(text, 10)).toBe('Hello worl…');
    expect(truncate('Short', 10)).toBe('Short');
  });

  it('generates unique random IDs', () => {
    const id1 = generateId();
    const id2 = generateId();
    expect(id1).toBeDefined();
    expect(id1).not.toBe(id2);
  });

  it('estimates page count realistically based on word count and images', () => {
    // 450 words ≈ 1 page
    const sampleWords = new Array(450).fill('word').join(' ');
    const estimate = estimatePageCount(sampleWords, 0);
    expect(estimate).toBeCloseTo(1.0, 1);

    // Short text ≈ 0.2 pages
    const shortText = 'Short activity notes performed today.';
    expect(estimatePageCount(shortText, 0)).toBeLessThan(0.2);

    // Short text with 2 images
    const withImages = estimatePageCount(shortText, 2);
    expect(withImages).toBeGreaterThan(0.5);
  });
});
