import { useNavigate } from 'react-router-dom';
import { PlusCircle, BookOpen, Clock, CheckCircle } from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import { Card, Badge, Button, PageWrapper, Spinner, EmptyState } from '../components/ui';
import { formatDate, getInternshipWeek, truncate } from '../utils/helpers';
import { todayISO } from '../utils/helpers';

export function DashboardPage() {
  const { entries, settings, loadingEntries } = useLogbook();
  const navigate = useNavigate();

  const today = todayISO();
  const currentWeek = getInternshipWeek(today, settings.internshipStart);
  const totalEntries = entries.length;
  const completedEntries = entries.filter((e) => e.status === 'completed').length;
  const draftEntries = entries.filter((e) => e.status === 'draft').length;
  const recentEntries = entries.slice(0, 5);

  // Group entries by month for monthly overview
  const monthGroups = entries.reduce<Record<string, number>>((acc, e) => {
    const key = e.date.slice(0, 7); // YYYY-MM
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const months = Object.entries(monthGroups)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 3);

  return (
    <PageWrapper title="Dashboard" subtitle={`Week ${currentWeek ?? '—'} of your internship`}>
      {/* New Entry CTA */}
      <Button
        className="w-full mb-6"
        size="lg"
        icon={<PlusCircle className="h-5 w-5" />}
        onClick={() => navigate('/entries/new')}
      >
        New Entry
      </Button>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Card className="p-3 text-center">
          <p className="text-2xl font-bold text-navy-900">{totalEntries}</p>
          <p className="text-xs text-navy-500 mt-0.5">Total</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-2xl font-bold text-emerald-600">{completedEntries}</p>
          <p className="text-xs text-navy-500 mt-0.5">Completed</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-2xl font-bold text-amber-600">{draftEntries}</p>
          <p className="text-xs text-navy-500 mt-0.5">Drafts</p>
        </Card>
      </div>

      {/* Internship info */}
      <Card className="p-4 mb-6">
        <h2 className="text-sm font-semibold text-navy-700 mb-2">Internship Details</h2>
        <div className="space-y-1 text-sm text-navy-600">
          <p><span className="font-medium text-navy-800">Organisation:</span> {settings.organisation}</p>
          <p><span className="font-medium text-navy-800">Department:</span> {settings.department}</p>
          <p><span className="font-medium text-navy-800">University:</span> {settings.university}</p>
          <p>
            <span className="font-medium text-navy-800">Period:</span>{' '}
            {settings.internshipStart} → {settings.internshipEnd}
          </p>
          {currentWeek && (
            <p><span className="font-medium text-navy-800">Current Week:</span> Week {currentWeek}</p>
          )}
        </div>
      </Card>

      {/* Recent entries */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-navy-700">Recent Entries</h2>
          {entries.length > 0 && (
            <button
              onClick={() => navigate('/logbook')}
              className="text-xs text-blue-600 hover:underline"
            >
              View all
            </button>
          )}
        </div>

        {loadingEntries ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : recentEntries.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-10 w-10" />}
            title="No entries yet"
            description="Create your first logbook entry to get started."
          />
        ) : (
          <div className="space-y-2">
            {recentEntries.map((entry) => {
              const week = getInternshipWeek(entry.date, settings.internshipStart);
              return (
                <Card
                  key={entry.id}
                  className="p-3 cursor-pointer hover:border-blue-200 transition-colors"
                  onClick={() => navigate(`/entries/${entry.id}`)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-navy-800 truncate">
                        {entry.title || '(Untitled Draft)'}
                      </p>
                      <p className="text-xs text-navy-500 mt-0.5">
                        {formatDate(entry.date)}
                        {week ? ` · Week ${week}` : ''}
                      </p>
                      {entry.genActivities && (
                        <p className="text-xs text-navy-400 mt-1 line-clamp-2">
                          {truncate(entry.genActivities, 100)}
                        </p>
                      )}
                    </div>
                    <Badge variant={entry.status === 'completed' ? 'completed' : 'draft'}>
                      {entry.status === 'completed' ? (
                        <span className="flex items-center"><CheckCircle className="h-3 w-3 mr-1" />Done</span>
                      ) : (
                        <span className="flex items-center"><Clock className="h-3 w-3 mr-1" />Draft</span>
                      )}
                    </Badge>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Monthly overview */}
      {months.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-navy-700 mb-3">Monthly Overview</h2>
          <Card className="divide-y divide-navy-50">
            {months.map(([month, count]) => {
              const [y, m] = month.split('-');
              const label = new Date(+y, +m - 1).toLocaleDateString('en-MY', {
                year: 'numeric',
                month: 'long',
              });
              return (
                <div key={month} className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-sm text-navy-700">{label}</span>
                  <span className="text-sm font-semibold text-navy-900">
                    {count} {count === 1 ? 'entry' : 'entries'}
                  </span>
                </div>
              );
            })}
          </Card>
        </div>
      )}
    </PageWrapper>
  );
}
