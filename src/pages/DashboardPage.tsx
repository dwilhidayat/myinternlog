import { useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  BookOpen,
  Clock,
  Calendar,
  Building2,
  ArrowRight,
  Sparkles,
  FileText,
  Layers,
  FileCheck,
  ImageIcon,
  Flame,
  Check,
  BarChart3,
  Lightbulb,
} from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import {
  Card,
  Badge,
  Button,
  PageWrapper,
  Spinner,
  EmptyState,
  StatCard,
} from '../components/ui';
import { formatDate, getInternshipWeek, todayISO } from '../utils/helpers';
import { differenceInCalendarDays, parseISO } from 'date-fns';

export function DashboardPage() {
  const { entries, settings, loadingEntries } = useLogbook();
  const navigate = useNavigate();

  const today = todayISO();
  const currentWeek = getInternshipWeek(today, settings.internshipStart);
  const totalEntries = entries.length;
  const completedEntries = entries.filter((e) => e.status === 'completed').length;
  const draftEntries = entries.filter((e) => e.status === 'draft').length;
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

  // ─── 2. Deep Statistical Analytics based on Inserted Content ─────────────────
  const uniqueDates = new Set(entries.map((e) => e.date));
  const uniqueDaysLogged = uniqueDates.size;
  const estimatedHours = uniqueDaysLogged * 8; // standard 8 working hours per day

  let totalWords = 0;
  let totalPhotos = 0;
  let entriesWithIssues = 0;
  let entriesWithSolutions = 0;
  let entriesWithKnowledge = 0;
  let entriesWithAi = 0;

  for (const e of entries) {
    const combined = [
      e.rawActivities, e.genActivities,
      e.rawIssues, e.genIssues,
      e.rawSolutions, e.genSolutions,
      e.rawKnowledge, e.genKnowledge,
      e.rawOutcomes, e.genOutcomes,
      e.rawReflection, e.genReflection,
    ].filter(Boolean).join(' ');

    if (combined) {
      const words = combined.trim().split(/\s+/).filter(Boolean).length;
      totalWords += words;
    }

    totalPhotos += (e.images || []).length;
    if (e.rawIssues || e.genIssues) entriesWithIssues++;
    if (e.rawSolutions || e.genSolutions) entriesWithSolutions++;
    if (e.rawKnowledge || e.genKnowledge) entriesWithKnowledge++;
    if (e.genActivities) entriesWithAi++;
  }

  const avgWordsPerEntry = totalEntries > 0 ? Math.round(totalWords / totalEntries) : 0;
  const problemResolutionRate = entriesWithIssues > 0
    ? Math.round((entriesWithSolutions / entriesWithIssues) * 100)
    : 100;
  const completionRate = totalEntries > 0 ? Math.round((completedEntries / totalEntries) * 100) : 0;
  const aiAdoptionRate = totalEntries > 0 ? Math.round((entriesWithAi / totalEntries) * 100) : 0;

  // ─── 3. Category Distribution ────────────────────────────────────────────────
  const categoryCounts: Record<string, number> = {};
  for (const e of entries) {
    const cat = e.category?.trim() || 'General Tasks';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  }
  const sortedCategories = Object.entries(categoryCounts).sort(([, a], [, b]) => b - a);

  // ─── 4. Current Work Week Attendance Tracker (Monday to Friday) ──────────────
  const now = new Date();
  const currentDayOfWeek = now.getDay(); // 0 is Sunday, 1 is Monday ...
  const distanceToMonday = (currentDayOfWeek + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - distanceToMonday);

  const currentWorkWeek = [0, 1, 2, 3, 4].map((offset) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dayNum = String(d.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${dayNum}`;

    const dayName = d.toLocaleDateString('en-MY', { weekday: 'short' });
    const formattedShort = d.toLocaleDateString('en-MY', { month: 'short', day: 'numeric' });
    const entryForDay = entries.find((e) => e.date === iso);
    const isToday = iso === today;
    const isFuture = iso > today;

    return {
      iso,
      dayName,
      formattedShort,
      entry: entryForDay,
      isToday,
      isFuture,
    };
  });

  // Calculate streak (consecutive recent days logged)
  let streak = 0;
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
      {/* ─── Hero Overview Banner (Sophisticated Dark Slate with High Contrast) ─ */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 text-white shadow-sm mb-6">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-semibold mb-3">
              <Sparkles className="h-3.5 w-3.5 text-blue-400" />
              <span>Internship Statistics & Analytics</span>
              {currentWeek && <span className="text-slate-400">• Week {currentWeek}</span>}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Logbook Activity Dashboard
            </h1>

            <p className="mt-2 text-sm sm:text-base text-slate-300 font-normal leading-relaxed">
              Track your internship documentation progress, writing volume, weekly consistency, and problem-solving metrics in real-time.
            </p>

            {/* Timeline Progress Bar */}
            {settings.internshipStart && settings.internshipEnd && (
              <div className="mt-5 max-w-md bg-slate-800/80 rounded-2xl p-3.5 border border-slate-700/80">
                <div className="flex justify-between items-center text-xs text-slate-300 mb-1.5 font-medium">
                  <span>Placement Duration ({timelinePercent}% completed)</span>
                  <span className="font-bold text-white">{remainingDays} days remaining</span>
                </div>
                <div className="h-2 w-full bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-500"
                    style={{ width: `${timelinePercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 flex-shrink-0">
            <Button
              size="lg"
              className="bg-blue-600 text-white hover:bg-blue-500 font-bold shadow-sm"
              icon={<PlusCircle className="h-5 w-5" />}
              onClick={() => navigate('/entries/new')}
            >
              Record Today's Log
            </Button>
            <Button
              variant="outline"
              size="md"
              className="bg-slate-800 text-slate-100 hover:bg-slate-700 border-slate-700 font-medium"
              icon={<BookOpen className="h-4 w-4 text-slate-300" />}
              onClick={() => navigate('/logbook')}
            >
              Browse All Entries
            </Button>
          </div>
        </div>

        {/* Subtle background glow */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />
      </div>

      {/* ─── 4 Primary Metric Cards ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard
          title="Total Logged Entries"
          value={totalEntries}
          subtitle={`${completedEntries} done (${completionRate}%) · ${draftEntries} drafts`}
          icon={<Layers className="h-5 w-5 text-blue-600" />}
        />
        <StatCard
          title="Active Days Worked"
          value={uniqueDaysLogged}
          subtitle={`~${estimatedHours} documented hours`}
          icon={<Calendar className="h-5 w-5 text-indigo-600" />}
        />
        <StatCard
          title="Total Words Written"
          value={totalWords.toLocaleString()}
          subtitle={`Avg. ${avgWordsPerEntry} words / entry`}
          icon={<FileText className="h-5 w-5 text-emerald-600" />}
        />
        <StatCard
          title="Evidence Photos"
          value={totalPhotos}
          subtitle="Attached screenshots"
          icon={<ImageIcon className="h-5 w-5 text-amber-600" />}
        />
      </div>

      {/* ─── Current Week Attendance / Consistency Grid ─────────────────────── */}
      <Card className="p-5 sm:p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-blue-600" />
              This Week's Attendance & Log Status
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Workdays for the current week (Monday through Friday)
            </p>
          </div>

          {streak > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
              <Flame className="h-4 w-4 text-amber-600 fill-amber-500" />
              <span>{streak}-Day Logging Streak!</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {currentWorkWeek.map((day) => {
            const hasEntry = Boolean(day.entry);
            const isCompleted = day.entry?.status === 'completed';

            return (
              <div
                key={day.iso}
                className={`rounded-2xl p-3.5 border transition-all ${
                  day.isToday
                    ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20'
                    : hasEntry
                    ? 'border-slate-200 bg-white'
                    : 'border-slate-200/80 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-bold ${day.isToday ? 'text-blue-700' : 'text-slate-600'}`}>
                    {day.dayName}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {day.formattedShort}
                  </span>
                </div>

                <div className="mt-2">
                  {hasEntry ? (
                    <button
                      onClick={() => navigate(`/entries/${day.entry?.id}`)}
                      className="w-full text-left group"
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <Check className="h-3 w-3 text-emerald-600 stroke-[3]" />
                            Done
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            <Clock className="h-3 w-3 text-amber-600" />
                            Draft
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-800 group-hover:text-blue-600 line-clamp-1 transition-colors mt-1">
                        {day.entry?.title || '(Draft Entry)'}
                      </p>
                    </button>
                  ) : day.isFuture ? (
                    <span className="text-xs text-slate-400 italic flex items-center gap-1 py-1">
                      Upcoming
                    </span>
                  ) : (
                    <button
                      onClick={() => navigate(`/entries/new?date=${day.iso}`)}
                      className="w-full text-xs font-semibold text-blue-700 hover:text-blue-800 hover:bg-blue-50 border border-blue-200/80 rounded-xl py-1.5 px-2 flex items-center justify-center gap-1 transition-colors"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>Log Day</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* ─── Detailed Statistics Breakdown Grid ─────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Category Breakdown (Col 1 & 2) */}
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <BarChart3 className="h-4.5 w-4.5 text-blue-600" />
                Category Distribution
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Breakdown of tasks and project areas recorded
              </p>
            </div>
            <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
              {sortedCategories.length} Categories
            </span>
          </div>

          {sortedCategories.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs">
              No categories recorded yet. Specify categories when creating entries to see the distribution.
            </div>
          ) : (
            <div className="space-y-3.5">
              {sortedCategories.map(([cat, count]) => {
                const percent = Math.round((count / Math.max(1, totalEntries)) * 100);
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{cat}</span>
                      <span className="text-slate-600 font-medium">
                        {count} {count === 1 ? 'entry' : 'entries'} ({percent}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Quality & Problem Solving Metrics (Col 3) */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Lightbulb className="h-4.5 w-4.5 text-amber-500" />
              Learning Quality
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Reflection & problem resolution statistics
            </p>
          </div>

          {/* Problem Resolution Rate */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="text-slate-700">Problem Resolution Rate</span>
              <span className="text-blue-700 font-bold">{problemResolutionRate}%</span>
            </div>
            <p className="text-[11px] text-slate-500">
              {entriesWithSolutions} of {entriesWithIssues} challenges documented have solutions.
            </p>
          </div>

          {/* Knowledge Captured */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="text-slate-700">Skills & Knowledge Captured</span>
              <span className="text-emerald-700 font-bold">{entriesWithKnowledge} logs</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Entries containing new technical concepts or tools learned.
            </p>
          </div>

          {/* AI Assistance Rate */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="text-slate-700">AI Sentence Polishing Rate</span>
              <span className="text-indigo-700 font-bold">{aiAdoptionRate}%</span>
            </div>
            <p className="text-[11px] text-slate-500">
              {entriesWithAi} logs expanded into formal university sentences with Gemini.
            </p>
          </div>
        </Card>
      </div>

      {/* ─── Bottom Layout: Recent Entries & Placement Info ──────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Recent Entries */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <FileCheck className="h-4.5 w-4.5 text-blue-600" />
                Recent Daily Entries
              </h2>
              <p className="text-xs text-slate-500">Latest recorded internship tasks and reflection</p>
            </div>
            {entries.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/logbook')}
                className="text-blue-600 font-semibold flex items-center gap-1 hover:text-blue-700"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {loadingEntries ? (
            <Card className="flex justify-center py-16">
              <Spinner size="lg" />
            </Card>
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
                          <span className="text-xs font-semibold text-slate-500">
                            {formatDate(entry.date)}
                          </span>
                          {week && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              Week {week}
                            </span>
                          )}
                          {entry.category && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 truncate max-w-[140px]">
                              {entry.category}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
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
                        <span className="text-[11px] font-semibold text-slate-400 group-hover:text-blue-600 flex items-center gap-0.5 transition-colors">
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
                        <span className="font-semibold text-slate-800">{label}</span>
                        <span className="font-bold text-slate-900">{count} {count === 1 ? 'entry' : 'entries'}</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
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
