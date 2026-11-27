import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  BookOpen,
  Calendar,
  ArrowRight,
  FileStack,
  ArrowUpRight,
  FileText,
} from 'lucide-react';
import { differenceInCalendarDays, parseISO, startOfWeek, format } from 'date-fns';
import { useLogbook } from '../contexts/LogbookContext';
import {
  Card,
  Badge,
  Button,
  PageWrapper,
  Skeleton,
  EmptyState,
} from '../components/ui';
import { getInternshipWeek, todayISO } from '../utils/helpers';
import { AttendanceCalendar } from '../components/AttendanceCalendar';

export function DashboardPage() {
  const { entries, settings, loadingEntries } = useLogbook();
  const navigate = useNavigate();
  const [breakdownTab, setBreakdownTab] = useState<'categories' | 'months'>('categories');

  const today = todayISO();
  const currentWeek = getInternshipWeek(today, settings.internshipStart);
  const totalEntries = entries.length;
  const completedEntries = entries.filter((e) => e.status === 'completed').length;
  const draftEntries = entries.filter((e) => e.status === 'draft').length;
  const recentEntries = entries.slice(0, 6);

  // 1. Placement Timeline Calculations
  let totalInternshipDays = 0;
  let elapsedDays = 0;
  let remainingDays = 0;
  let timelinePercent = 0;

  try {
    if (settings.internshipStart && settings.internshipEnd) {
      const start = parseISO(settings.internshipStart);
      const end = parseISO(settings.internshipEnd);
      const now = parseISO(today);

      totalInternshipDays = Math.max(1, differenceInCalendarDays(end, start));
      const daysFromStart = differenceInCalendarDays(now, start);

      elapsedDays = Math.min(totalInternshipDays, Math.max(0, daysFromStart));
      remainingDays = Math.max(0, differenceInCalendarDays(end, now));
      timelinePercent = Math.min(100, Math.max(0, Math.round((elapsedDays / totalInternshipDays) * 100)));
    }
  } catch {
    // fallback
  }

  // 2. This Week's Workdays Logged (Mon-Fri)
  const entryDateSet = new Set(entries.map((e) => e.date));
  let thisWeekLogged = 0;
  try {
    const weekStart = startOfWeek(parseISO(today), { weekStartsOn: 1 });
    for (let offset = 0; offset < 5; offset++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + offset);
      if (entryDateSet.has(format(d, 'yyyy-MM-dd'))) {
        thisWeekLogged++;
      }
    }
  } catch {
    // fallback
  }

  // 3. Category Distribution
  const categoryCounts: Record<string, number> = {};
  for (const e of entries) {
    const cat = e.category?.trim() || 'General Tasks';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  }
  const sortedCategories = Object.entries(categoryCounts).sort(([, a], [, b]) => b - a);

  // 4. Streak Calculation
  let streak = 0;
  const sortedDatesDesc = Array.from(entryDateSet).sort().reverse();
  if (sortedDatesDesc.length > 0) {
    let checkDate = parseISO(sortedDatesDesc[0]);
    const diffFromToday = differenceInCalendarDays(parseISO(today), checkDate);
    if (diffFromToday <= 1) {
      streak = 1;
      for (let i = 1; i < sortedDatesDesc.length; i++) {
        const prevDate = parseISO(sortedDatesDesc[i]);
        if (differenceInCalendarDays(checkDate, prevDate) === 1) {
          streak++;
          checkDate = prevDate;
        } else {
          break;
        }
      }
    }
  }

  // 5. Monthly Volumes
  const monthGroups = entries.reduce<Record<string, number>>((acc, e) => {
    const key = e.date.slice(0, 7);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const months = Object.entries(monthGroups)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 5);

  const hasLoggedToday = entryDateSet.has(today);

  return (
    <PageWrapper maxWidth="6xl">
      {/* Editorial Placement Masthead */}
      <div className="paper-card rounded-2xl overflow-hidden mb-5 border-t-[3px] border-t-[#1e3a5f]">
        <div className="p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                <span className="font-semibold text-[#1e3a5f]">
                  {settings.organisation || 'Industrial Training'}
                </span>
                {settings.department && (
                  <>
                    <span className="text-stone-300">/</span>
                    <span className="text-stone-600">{settings.department}</span>
                  </>
                )}
                {currentWeek && (
                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eef2f7] text-[#1e3a5f] border border-[#d5e0ec]">
                    Week {currentWeek}
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-[32px] font-semibold tracking-tight text-[#152232] leading-tight">
                Industrial Training Logbook
              </h1>

              <p className="text-sm text-stone-500 leading-relaxed max-w-xl">
                {hasLoggedToday
                  ? "Today's activity record is logged. Review your weekly attendance or compile your submission dossier."
                  : 'Document your daily engineering duties, track attendance across placement weeks, and export submission-ready Word & PDF dossiers.'}
              </p>

              {/* Placement Timeline Bar */}
              {settings.internshipStart && settings.internshipEnd && (
                <div className="pt-3 max-w-lg">
                  <div className="flex items-center justify-between text-[11px] font-mono text-stone-500 mb-1.5">
                    <span>{settings.internshipStart}</span>
                    <span className="font-semibold text-[#152232]">
                      {timelinePercent}% elapsed · {remainingDays}d left
                    </span>
                    <span>{settings.internshipEnd}</span>
                  </div>
                  <div className="h-2 w-full bg-[#efece5] rounded-full overflow-hidden border border-[#e5e0d5]">
                    <div
                      className="h-full bg-[#1e3a5f] rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(3, timelinePercent)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Action Cluster */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 flex-shrink-0 lg:min-w-[220px]">
              <Button
                size="lg"
                className="w-full"
                icon={<PlusCircle className="h-4 w-4" />}
                onClick={() => navigate('/entries/new')}
              >
                {hasLoggedToday ? 'Add Another Entry' : "Record Today's Log"}
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="md"
                  className="w-full"
                  icon={<FileStack className="h-3.5 w-3.5 text-[#1e3a5f]" />}
                  onClick={() => navigate('/logbook?compile=true')}
                >
                  Word / PDF
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  className="w-full"
                  icon={<BookOpen className="h-3.5 w-3.5 text-stone-500" />}
                  onClick={() => navigate('/logbook')}
                >
                  All Logs
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Integrated KPI Strip — Architectural Hairline Divider */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-[#ece8df] bg-[#faf9f6] divide-y lg:divide-y-0 divide-x divide-[#ece8df]">
          <div className="px-5 py-3.5">
            <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-stone-500">
              Recorded Logs
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold font-mono tabular-nums text-[#152232]">
                {totalEntries}
              </span>
              <span className="text-[11px] text-stone-500">
                {completedEntries} done · {draftEntries} draft
              </span>
            </div>
          </div>

          <div className="px-5 py-3.5">
            <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-stone-500">
              This Week (Mon–Fri)
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold font-mono tabular-nums text-[#152232]">
                {thisWeekLogged}
                <span className="text-sm font-medium text-stone-400">/5</span>
              </span>
              <span className="text-[11px] text-stone-500">workdays logged</span>
            </div>
          </div>

          <div className="px-5 py-3.5">
            <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-stone-500">
              Active Streak
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold font-mono tabular-nums text-[#152232]">
                {streak} {streak === 1 ? 'day' : 'days'}
              </span>
              <span className="text-[11px] text-stone-500">
                {streak > 0 ? 'consecutive' : 'start today'}
              </span>
            </div>
          </div>

          <div className="px-5 py-3.5">
            <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-stone-500">
              Remaining Duration
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold font-mono tabular-nums text-[#152232]">
                {settings.internshipEnd ? `${remainingDays}d` : '—'}
              </span>
              <span className="text-[11px] text-stone-500 truncate">
                {settings.internshipEnd ? `until ${settings.internshipEnd}` : 'set in settings'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance & Log Status Calendar */}
      <AttendanceCalendar
        entries={entries}
        internshipStart={settings.internshipStart}
        internshipEnd={settings.internshipEnd}
        streak={streak}
        onSelectDate={(iso) => navigate(`/entries/new?date=${iso}`)}
        onSelectEntry={(id) => navigate(`/entries/${id}`)}
      />

      {/* Asymmetric Bottom Layout: Editorial Ledger (2/3) + Context Rail (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Recent Daily Entries Ledger */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-end justify-between px-0.5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#152232] tracking-tight">
                Recent Daily Entries
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Latest industrial training records and technical notes
              </p>
            </div>
            {entries.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/logbook')}
                className="text-[#1e3a5f] font-semibold"
              >
                <span>Open archive</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {loadingEntries ? (
            <Card className="divide-y divide-[#efece5] overflow-hidden">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-4 flex gap-4">
                  <Skeleton className="h-12 w-12 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3 rounded-md" />
                    <Skeleton className="h-3.5 w-full rounded-md" />
                  </div>
                </div>
              ))}
            </Card>
          ) : recentEntries.length === 0 ? (
            <Card className="p-8">
              <EmptyState
                icon={<FileText className="h-7 w-7" />}
                title="Your logbook ledger is empty"
                description="Record your first daily internship activity to begin tracking attendance and compiling university reports."
                action={
                  <Button
                    onClick={() => navigate('/entries/new')}
                    icon={<PlusCircle className="h-4 w-4" />}
                  >
                    Create First Entry
                  </Button>
                }
              />
            </Card>
          ) : (
            <Card className="divide-y divide-[#efece5] overflow-hidden">
              {recentEntries.map((entry) => {
                const week = getInternshipWeek(entry.date, settings.internshipStart);
                const isDone = entry.status === 'completed';
                let dayNum = entry.date.slice(8, 10);
                let monthShort = entry.date.slice(5, 7);
                try {
                  const parsed = parseISO(entry.date);
                  dayNum = format(parsed, 'dd');
                  monthShort = format(parsed, 'MMM').toUpperCase();
                } catch {
                  // fallback
                }

                return (
                  <div
                    key={entry.id}
                    onClick={() => navigate(`/entries/${entry.id}`)}
                    className="p-4 sm:px-5 flex items-start gap-4 hover:bg-[#faf8f4] transition-colors cursor-pointer group"
                  >
                    {/* Left Archival Date Tile */}
                    <div className="w-12 shrink-0 rounded-lg border border-[#e7e4dc] bg-[#faf9f6] py-1.5 text-center group-hover:border-[#c3d3e5] group-hover:bg-[#f2f5f9] transition-colors">
                      <span className="block text-[10px] font-mono font-semibold text-stone-500 uppercase leading-none">
                        {monthShort}
                      </span>
                      <span className="block text-lg font-mono font-bold text-[#152232] leading-tight mt-0.5 tabular-nums">
                        {dayNum}
                      </span>
                    </div>

                    {/* Center Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {week !== null && (
                          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#eef2f7] text-[#1e3a5f]">
                            W{week}
                          </span>
                        )}
                        {entry.category && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#f3f0e9] text-stone-700 border border-[#e7e4dc] truncate max-w-[160px]">
                            {entry.category}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-semibold text-[#152232] group-hover:text-[#1e3a5f] transition-colors truncate">
                        {entry.title || '(Untitled Draft)'}
                      </h3>

                      <p className="text-xs text-stone-600 mt-1 line-clamp-2 leading-relaxed">
                        {entry.genActivities || entry.rawActivities || 'No activity summary recorded yet.'}
                      </p>
                    </div>

                    {/* Right Status & Affordance */}
                    <div className="flex flex-col items-end justify-between gap-2.5 shrink-0">
                      <Badge variant={isDone ? 'completed' : 'draft'}>
                        {isDone ? 'Completed' : 'Draft'}
                      </Badge>
                      <span className="text-[11px] font-medium text-stone-400 group-hover:text-[#1e3a5f] inline-flex items-center gap-0.5 transition-colors">
                        <span>Open</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </Card>
          )}
        </div>

        {/* Right Context Rail: Placement Profile & Activity Breakdown */}
        <div className="space-y-5">
          {/* Placement Profile */}
          <Card className="p-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#efece5] mb-3.5">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#152232]">
                Placement Profile
              </h3>
              <button
                type="button"
                onClick={() => navigate('/settings')}
                className="text-xs font-semibold text-[#1e3a5f] hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                  Organisation
                </dt>
                <dd className="font-semibold text-[#152232] mt-0.5 text-sm">
                  {settings.organisation || 'Not configured'}
                </dd>
              </div>

              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                  Department
                </dt>
                <dd className="font-medium text-stone-700 mt-0.5">
                  {settings.department || 'Not configured'}
                </dd>
              </div>

              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                  University
                </dt>
                <dd className="font-medium text-stone-700 mt-0.5">
                  {settings.university || 'Universiti Utara Malaysia (UUM)'}
                </dd>
              </div>

              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                  Training Period
                </dt>
                <dd className="flex items-center gap-1.5 mt-0.5 font-mono text-[11px] font-medium text-stone-700">
                  <Calendar className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  <span>
                    {settings.internshipStart} → {settings.internshipEnd}
                  </span>
                </dd>
              </div>
            </dl>
          </Card>

          {/* Consolidated Activity Breakdown (Categories / Months Switcher) */}
          {(sortedCategories.length > 0 || months.length > 0) && (
            <Card className="p-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#efece5] mb-3.5 gap-2">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#152232]">
                  Log Distribution
                </h3>
                <div className="inline-flex bg-[#efece5] p-0.5 rounded-md text-[11px]">
                  <button
                    type="button"
                    onClick={() => setBreakdownTab('categories')}
                    className={`px-2 py-0.5 rounded font-medium cursor-pointer transition-colors ${
                      breakdownTab === 'categories'
                        ? 'bg-white text-[#152232] font-semibold shadow-2xs'
                        : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    Topics
                  </button>
                  <button
                    type="button"
                    onClick={() => setBreakdownTab('months')}
                    className={`px-2 py-0.5 rounded font-medium cursor-pointer transition-colors ${
                      breakdownTab === 'months'
                        ? 'bg-white text-[#152232] font-semibold shadow-2xs'
                        : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    Months
                  </button>
                </div>
              </div>

              {breakdownTab === 'categories' ? (
                <div className="space-y-3">
                  {sortedCategories.slice(0, 6).map(([cat, count]) => {
                    const percent = Math.round((count / Math.max(1, totalEntries)) * 100);
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between items-center text-xs gap-2">
                          <span className="font-medium text-stone-700 truncate">{cat}</span>
                          <span className="font-mono tabular-nums text-[#152232] font-semibold shrink-0">
                            {count} <span className="text-stone-400 font-normal">({percent}%)</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#efece5] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#1e3a5f] rounded-full"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  {months.map(([month, count]) => {
                    const [y, m] = month.split('-');
                    const label = new Date(+y, +m - 1).toLocaleDateString('en-MY', {
                      year: 'numeric',
                      month: 'short',
                    });
                    const barPercent = Math.min(100, Math.round((count / Math.max(1, totalEntries)) * 100));
                    return (
                      <div key={month} className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-medium text-stone-700">{label}</span>
                          <span className="font-mono tabular-nums text-[#152232] font-semibold">
                            {count} {count === 1 ? 'log' : 'logs'}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#efece5] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#1e3a5f] rounded-full"
                            style={{ width: `${barPercent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
