import { describe, it, expect, beforeEach } from 'vitest';
import {
  createEntry,
  fetchEntries,
  fetchUserSettings,
  saveUserSettings,
} from '../services/firestoreService';

describe('Security, Multi-device Persistence & User Data Isolation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('ensures each user data is strictly isolated and users cannot access other users records (Test 22)', async () => {
    const userA = 'student-alice-uid';
    const userB = 'student-bob-uid';

    // Alice creates an entry
    await createEntry(userA, {
      userId: userA,
      date: '2026-10-22',
      title: "Alice's Confidential Perodua Logbook",
      category: 'Innovation',
      status: 'completed',
      rawActivities: 'Worked on proprietary algorithm',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: 'I worked on algorithm performance optimization.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    });

    // Bob creates an entry
    await createEntry(userB, {
      userId: userB,
      date: '2026-10-22',
      title: "Bob's Public Web Logbook",
      category: 'Documentation',
      status: 'completed',
      rawActivities: 'Updated documentation',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '',
      rawReflection: '',
      genActivities: 'I updated team onboarding documentation.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: '',
      genReflection: '',
      images: [],
    });

    // Alice fetches her entries: sees only hers
    const aliceEntries = await fetchEntries(userA);
    expect(aliceEntries.length).toBe(1);
    expect(aliceEntries[0].title).toBe("Alice's Confidential Perodua Logbook");

    // Bob fetches his entries: sees only his
    const bobEntries = await fetchEntries(userB);
    expect(bobEntries.length).toBe(1);
    expect(bobEntries[0].title).toBe("Bob's Public Web Logbook");

    // Bob CANNOT see Alice's entries
    const bobHasAliceData = bobEntries.some((e) => e.userId === userA || e.title.includes('Alice'));
    expect(bobHasAliceData).toBe(false);
  }, 15000);

  it('maintains default internship settings and allows persistence of custom modifications (Section 2 & 10)', async () => {
    const userId = 'student-carol';

    // Check defaults
    const initialSettings = await fetchUserSettings(userId);
    expect(initialSettings.organisation).toBe('Perodua HQ Rawang');
    expect(initialSettings.department).toBe('Innovation and Digital Excellence (I-Dex)');
    expect(initialSettings.university).toBe('Universiti Utara Malaysia (UUM)');
    expect(initialSettings.internshipStart).toBe('2026-09-21');
    expect(initialSettings.internshipEnd).toBe('2027-03-22');

    // Update settings
    await saveUserSettings(userId, {
      ...initialSettings,
      department: 'Software Architecture & Quality Assurance',
      supervisorName: 'Ir. Ahmad Zaki',
      supervisorTitle: 'Principal Innovation Specialist',
    });

    // Verify persistence across reloads / sessions
    const reloadedSettings = await fetchUserSettings(userId);
    expect(reloadedSettings.department).toBe('Software Architecture & Quality Assurance');
    expect(reloadedSettings.supervisorName).toBe('Ir. Ahmad Zaki');
    expect(reloadedSettings.supervisorTitle).toBe('Principal Innovation Specialist');
    expect(reloadedSettings.organisation).toBe('Perodua HQ Rawang');
  }, 15000);
});
