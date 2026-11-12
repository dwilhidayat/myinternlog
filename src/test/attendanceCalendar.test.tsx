import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AttendanceCalendar } from '../components/AttendanceCalendar';
import type { LogbookEntry } from '../types';

const mockEntries: LogbookEntry[] = [
  {
    id: 'entry-1',
    userId: 'user-1',
    date: '2026-11-09',
    title: 'Automated CI/CD Pipeline Setup',
    category: 'DevOps',
    status: 'completed',
    rawActivities: 'Built pipeline',
    rawIssues: '',
    rawSolutions: '',
    rawKnowledge: '',
    rawOutcomes: '',
    rawReflection: '',
    genActivities: 'Configured automated CI/CD pipeline.',
    genIssues: '',
    genSolutions: '',
    genKnowledge: '',
    genOutcomes: '',
    genReflection: '',
    images: [],
    createdAt: '2026-11-09T08:00:00Z',
    updatedAt: '2026-11-09T08:00:00Z',
  },
  {
    id: 'entry-2',
    userId: 'user-1',
    date: '2026-11-11',
    title: 'Database Schema Migration',
    category: 'Backend',
    status: 'draft',
    rawActivities: 'Drafted schema',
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
    createdAt: '2026-11-11T08:00:00Z',
    updatedAt: '2026-11-11T08:00:00Z',
  },
];

describe('AttendanceCalendar Component', () => {
  it('renders Month View by default with calendar grid', () => {
    const handleSelectDate = vi.fn();
    const handleSelectEntry = vi.fn();

    render(
      <AttendanceCalendar
        entries={mockEntries}
        streak={3}
        onSelectDate={handleSelectDate}
        onSelectEntry={handleSelectEntry}
      />
    );

    expect(screen.getByText(/Attendance & Log Status/i)).toBeDefined();
    expect(screen.getByText(/3-Day Streak!/i)).toBeDefined();
    // Week days header
    expect(screen.getByText('Mon')).toBeDefined();
    expect(screen.getByText('Fri')).toBeDefined();
    expect(screen.getByText('Sun')).toBeDefined();
  });

  it('navigates to entry when a logged day is clicked', () => {
    const handleSelectDate = vi.fn();
    const handleSelectEntry = vi.fn();

    render(
      <AttendanceCalendar
        entries={mockEntries}
        streak={1}
        onSelectDate={handleSelectDate}
        onSelectEntry={handleSelectEntry}
      />
    );

    // Click completed entry title
    const entryElement = screen.getByText('Automated CI/CD Pipeline Setup');
    fireEvent.click(entryElement);

    expect(handleSelectEntry).toHaveBeenCalledWith('entry-1');
  });

  it('switches to Week View when Week button is clicked', () => {
    const handleSelectDate = vi.fn();
    const handleSelectEntry = vi.fn();

    render(
      <AttendanceCalendar
        entries={mockEntries}
        streak={0}
        onSelectDate={handleSelectDate}
        onSelectEntry={handleSelectEntry}
      />
    );

    const weekButton = screen.getByRole('button', { name: /week/i });
    fireEvent.click(weekButton);

    // Week View displays standard Mon-Fri cards
    expect(screen.getByText(/Workdays for the selected week/i)).toBeDefined();
  });
});
