// Core data types for MyInternLog

export interface UserSettings {
  organisation: string;
  department: string;
  university: string;
  internshipStart: string; // ISO date string YYYY-MM-DD
  internshipEnd: string;   // ISO date string YYYY-MM-DD
  supervisorName?: string;
  supervisorTitle?: string;
  geminiApiKey?: string;
}

export const DEFAULT_SETTINGS: UserSettings = {
  organisation: 'Perodua HQ Rawang',
  department: 'Innovation and Digital Excellence (I-Dex)',
  university: 'Universiti Utara Malaysia (UUM)',
  internshipStart: '2026-09-21',
  internshipEnd: '2027-03-22',
  supervisorName: '',
  supervisorTitle: '',
  geminiApiKey: '',
};

export type EntryStatus = 'draft' | 'completed';

export interface EntryImage {
  id: string;
  storageUrl: string;       // Firebase Storage download URL
  storagePath: string;      // Firebase Storage path (for deletion)
  fileName: string;
  includeInExport: boolean; // Whether to include in Word export
}

export interface LogbookEntry {
  id: string;
  userId: string;
  date: string;             // ISO date string YYYY-MM-DD
  title: string;
  category: string;
  status: EntryStatus;

  // Raw user notes (input)
  rawActivities: string;
  rawIssues: string;
  rawSolutions: string;
  rawKnowledge: string;
  rawOutcomes: string;
  rawReflection: string;

  // AI-generated / edited content (output)
  genActivities: string;
  genIssues: string;
  genSolutions: string;
  genKnowledge: string;
  genOutcomes: string;
  genReflection: string;

  images: EntryImage[];

  createdAt: string;        // ISO timestamp
  updatedAt: string;        // ISO timestamp
}

export type SectionKey =
  | 'Activities'
  | 'Issues'
  | 'Solutions'
  | 'Knowledge'
  | 'Outcomes'
  | 'Reflection';

export interface SectionMeta {
  key: SectionKey;
  label: string;
  rawField: keyof LogbookEntry;
  genField: keyof LogbookEntry;
  placeholder: string;
  required: boolean;
}

export const SECTIONS: SectionMeta[] = [
  {
    key: 'Activities',
    label: 'Activities Performed',
    rawField: 'rawActivities',
    genField: 'genActivities',
    placeholder: 'Enter short notes about what you did today, e.g.:\n- Installed Playwright\n- Practised automated login testing',
    required: false,
  },
  {
    key: 'Issues',
    label: 'Issues or Challenges Encountered',
    rawField: 'rawIssues',
    genField: 'genIssues',
    placeholder: 'Optional. Describe any problems you encountered.',
    required: false,
  },
  {
    key: 'Solutions',
    label: 'Solutions or Actions Taken',
    rawField: 'rawSolutions',
    genField: 'genSolutions',
    placeholder: 'Optional. Describe steps you took to address issues.',
    required: false,
  },
  {
    key: 'Knowledge',
    label: 'Knowledge or Skills Gained',
    rawField: 'rawKnowledge',
    genField: 'genKnowledge',
    placeholder: 'Optional. What did you learn today?',
    required: false,
  },
  {
    key: 'Outcomes',
    label: 'Outcomes or Achievements',
    rawField: 'rawOutcomes',
    genField: 'genOutcomes',
    placeholder: 'Optional. Actual results or completed work.',
    required: false,
  },
  {
    key: 'Reflection',
    label: 'Reflection or Next Steps',
    rawField: 'rawReflection',
    genField: 'genReflection',
    placeholder: 'Optional. What do you plan to do next or improve?',
    required: false,
  },
];
