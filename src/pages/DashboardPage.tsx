import { useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  BookOpen,
  Calendar,
  Building2,
  ArrowRight,
  FileCheck,
  BarChart3,
  Flame,
  Clock,
  Layers,
  FileStack,
} from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import {
  Card,
  Badge,
  Button,
  PageWrapper,
  Skeleton,
  EmptyState,
  StatCard,
} from '../components/ui';
import { formatDate, getInternshipWeek, todayISO } from '../utils/helpers';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { AttendanceCalendar } from '../components/AttendanceCalendar';

export function DashboardPage() {
  const { entries, settings, loadingEntries } = useLogbook();
  const navigate = useNavigate();

  const today = todayISO();
  const currentWeek = getInternshipWeek(today, settings.internshipStart);
  const totalEntries = entries.length;
  const recentEntries = entries.slice(0, 5);

  // ─── 1. Placement Timeline Calculations ──────────────────────────────────────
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

  // ─── 2. Category Distribution ────────────────────────────────────────────────
  const categoryCounts: Record<string, number> = {};
  for (const e of entries) {
    const cat = e.category?.trim() || 'General Tasks';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  }
  const sortedCategories = Object.entries(categoryCounts).sort(([, a], [, b]) => b - a);

  // ─── 3. Streak Calculation (consecutive recent days logged) ──────────────────
  let streak = 0;
  const uniqueDates = new Set(entries.map((e) => e.date));
  const sortedDatesDesc = Array.from(uniqueDates).sort().reverse();
  if (sortedDatesDesc.length > 0) {
    let checkDate = parseISO(sortedDatesDesc[0]);
    // If the latest logged date is today or yesterday, count streak backwards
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

  // Monthly groups
  const monthGroups = entries.reduce<Record<string, number>>((acc, e) => {
    const key = e.date.slice(0, 7);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const months = Object.entries(monthGroups)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 4);

  return (
    <PageWrapper maxWidth="6xl">
      {/* ─── Institutional Overview Header ───────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-slate-200/70 p-5 sm:p-6 mb-5 shadow-[0_1px_2px_0_rgba(0,0,0,0.02)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-xl space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="text-slate-800 font-semibold">{settings.organisation || 'Industrial Training'}</span>
              {settings.department && (
                <>
                  <span className="text-slate-300">•</span>
                  <span>{settings.department}</span>
                </>
              )}
              {currentWeek && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-700 font-semibold bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                    Week {currentWeek}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Internship Logbook Overview
            </h1>

            <p className="text-xs text-slate-500 leading-relaxed">
              Record daily industrial training tasks, track weekly attendance, and prepare formal university reports.
            </p>

            {/* Timeline Progress Bar */}
            {settings.internshipStart && settings.internshipEnd && (
              <div className="pt-2 max-w-md">
                <div className="flex justify-between items-center text-xs text-slate-600 mb-1 font-medium">
                  <span>Placement Duration ({timelinePercent}% completed)</span>
                  <span className="font-semibold text-slate-900 tabular-nums">{remainingDays} days remaining</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
                  <div
                    className="h-full bg-slate-900 rounded-full transition-all duration-500"
                    style={{ width: `${timelinePercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2 flex-shrink-0">
            <Button
              size="md"
              className="bg-slate-900 text-white hover:bg-slate-800 font-medium btn-tactile"
              icon={<PlusCircle className="h-4 w-4" />}
              onClick={() => navigate('/entries/new')}
            >
              Record Today's Log
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="md"
                className="font-medium flex-1 btn-tactile-white"
                icon={<BookOpen className="h-4 w-4 text-slate-500" />}
                onClick={() => navigate('/logbook')}
              >
                All Entries
              </Button>
              <Button
                variant="outline"
                size="md"
                className="font-medium flex-1 btn-tactile-white"
                icon={<FileStack className="h-4 w-4 text-slate-600" />}
                onClick={() => navigate('/logbook?compile=true')}
                title="Compile multi-page Word report"
              >
                Compile .docx
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Consolidated Placement Metrics Strip ───────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard
          title="Total Logs"
          value={totalEntries}
          subtitle={`${entries.filter((e) => e.status === 'completed').length} completed · ${entries.filter((e) => e.status === 'draft').length} drafts`}
          icon={<Layers className="h-4 w-4" />}
        />
        <StatCard
          title="Placement Timeline"
          value={settings.internshipStart && settings.internshipEnd ? `${timelinePercent}%` : 'Active'}
          subtitle={settings.internshipEnd ? `${remainingDays} days remaining` : 'Configured in settings'}
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          title="Logging Streak"
          value={`${streak} ${streak === 1 ? 'day' : 'days'}`}
          subtitle={streak > 0 ? 'Consecutive logs active' : 'Log today to start streak'}
          icon={<Flame className="h-4 w-4" />}
        />
        <StatCard
          title="Training Week"
          value={currentWeek ? `Week ${currentWeek}` : 'Week 1'}
          subtitle={settings.organisation || 'Industrial Training'}
          icon={<Building2 className="h-4 w-4" />}
        />
      </div>

      {/* ─── Attendance & Log Status Calendar (Month & Week Views) ─────────── */}
      <AttendanceCalendar
        entries={entries}
        internshipStart={settings.internshipStart}
        internshipEnd={settings.internshipEnd}
        streak={streak}
        onSelectDate={(iso) => navigate(`/entries/new?date=${iso}`)}
        onSelectEntry={(id) => navigate(`/entries/${id}`)}
      />

      {/* ─── Bottom Layout: Recent Entries & Placement Info ──────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Recent Entries */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <FileCheck className="h-4.5 w-4.5 text-slate-900" />
                Recent Daily Entries
              </h2>
              <p className="text-xs text-slate-500">Latest recorded internship tasks and reflection</p>
            </div>
            {entries.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/logbook')}
                className="text-slate-900 font-semibold flex items-center gap-1 hover:text-slate-700"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {loadingEntries ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-28 rounded-md" />
                    <Skeleton className="h-4 w-16 rounded-md" />
                  </div>
                  <Skeleton className="h-5 w-3/4 rounded-md" />
                  <Skeleton className="h-4 w-full rounded-md" />
                </Card>
              ))}
            </div>
          ) : recentEntries.length === 0 ? (
            <Card className="p-8">
              <EmptyState
                icon={<BookOpen className="h-10 w-10" />}
                title="No logbook entries yet"
                description="Start recording your daily internship tasks, issues solved, and key learnings."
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
            <div className="space-y-3">
              {recentEntries.map((entry) => {
                const week = getInternshipWeek(entry.date, settings.internshipStart);
                const isDone = entry.status === 'completed';
                return (
                  <Card
                    key={entry.id}
                    hoverEffect
                    className="p-4 cursor-pointer group"
                    onClick={() => navigate(`/entries/${entry.id}`)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono font-medium text-slate-500">
                            {formatDate(entry.date)}
                          </span>
                          {week && (
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              Week {week}
                            </span>
                          )}
                          {entry.category && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200 truncate max-w-[140px]">
                              {entry.category}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-semibold text-slate-900 group-hover:text-slate-700 transition-colors truncate">
                          {entry.title || '(Untitled Draft)'}
                        </h3>

                        <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                          {entry.genActivities || entry.rawActivities || 'No activity summary recorded yet.'}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        <Badge variant={isDone ? 'completed' : 'draft'}>
                          {isDone ? 'Completed' : 'Draft'}
                        </Badge>
                        <span className="text-[11px] font-medium text-slate-400 group-hover:text-slate-900 flex items-center gap-0.5 transition-colors">
                          <span>Open</span>
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column (1 Col): Placement Details & Monthly History */}
        <div className="space-y-6">
          {/* Internship Placement Card */}
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-100">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Placement Profile</h3>
                <p className="text-[11px] text-slate-500">Host organisation & schedule</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">Organisation</p>
                <p className="font-bold text-slate-900 mt-0.5 text-sm">{settings.organisation || 'Not configured'}</p>
              </div>

              <div>
                <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">Department</p>
                <p className="font-medium text-slate-800 mt-0.5">{settings.department || 'Not configured'}</p>
              </div>

              <div>
                <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">University</p>
                <p className="font-medium text-slate-800 mt-0.5">{settings.university || 'Universiti Utara Malaysia (UUM)'}</p>
              </div>

              <div>
                <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">Internship Period</p>
                <div className="flex items-center gap-1.5 mt-0.5 font-medium text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    {settings.internshipStart} → {settings.internshipEnd}
                  </span>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full mt-4 text-xs font-semibold"
              onClick={() => navigate('/settings')}
            >
              Update Placement Details
            </Button>
          </Card>

          {/* Category Distribution */}
          {sortedCategories.length > 0 && (
            <Card className="p-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-slate-900" />
                  Category Breakdown
                </h3>
                <span className="text-[11px] font-mono font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                  {sortedCategories.length}
                </span>
              </div>

              <div className="space-y-3">
                {sortedCategories.map(([cat, count]) => {
                  const percent = Math.round((count / Math.max(1, totalEntries)) * 100);
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-medium text-slate-700 truncate max-w-[170px]">{cat}</span>
                        <span className="font-mono tabular-nums text-slate-900 font-medium">{count} ({percent}%)</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-900 rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Monthly Breakdown History */}
          {months.length > 0 && (
            <Card className="p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-1">Monthly Volumes</h3>
              <p className="text-xs text-slate-500 mb-4">Entries logged per calendar month</p>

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
                        <span className="font-medium text-slate-800">{label}</span>
                        <span className="font-mono tabular-nums text-slate-900 font-medium">{count} {count === 1 ? 'entry' : 'entries'}</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-900 rounded-full"
                          style={{ width: `${barPercent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
