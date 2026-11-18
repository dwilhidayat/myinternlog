import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Search,
  Filter,
  Download,
  Edit,
  Trash2,
  Copy,
  Eye,
  BookOpen,
  FileSpreadsheet,
  FileCode,
  LayoutGrid,
  List,
  PlusCircle,
  X,
  Calendar,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import {
  Card,
  Badge,
  Button,
  PageWrapper,
  Skeleton,
  EmptyState,
  ConfirmDialog,
} from '../components/ui';
import { exportToWord } from '../services/wordExportService';
import { formatDate, getInternshipWeek, exportEntriesToCSV, exportEntriesToJSON } from '../utils/helpers';
import type { LogbookEntry } from '../types';

export function LogbookPage() {
  const { entries, settings, loadingEntries, removeEntry, copyEntry } = useLogbook();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState<'' | 'completed' | 'draft'>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showBackupMenu, setShowBackupMenu] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [deleteTarget, setDeleteTarget] = useState<LogbookEntry | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

  // Filtered & searched entries
  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (search) {
        const q = search.toLowerCase();
        const matchesTitle = e.title?.toLowerCase().includes(q);
        const matchesCategory = e.category?.toLowerCase().includes(q);
        const matchesRaw = e.rawActivities?.toLowerCase().includes(q);
        const matchesGen = e.genActivities?.toLowerCase().includes(q);
        const matchesIssues = e.genIssues?.toLowerCase().includes(q) || e.rawIssues?.toLowerCase().includes(q);
        const matchesKnowledge = e.genKnowledge?.toLowerCase().includes(q) || e.rawKnowledge?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesCategory && !matchesRaw && !matchesGen && !matchesIssues && !matchesKnowledge) {
          return false;
        }
      }
      if (filterMonth && !e.date.startsWith(filterMonth)) return false;
      if (filterCategory && e.category.toLowerCase() !== filterCategory.toLowerCase()) return false;
      if (filterStatus && e.status !== filterStatus) return false;
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      return true;
    });
  }, [entries, search, filterMonth, filterCategory, filterStatus, dateFrom, dateTo]);

  // Unique months for filter
  const months = useMemo(() => {
    const seen = new Set<string>();
    entries.forEach((e) => seen.add(e.date.slice(0, 7)));
    return Array.from(seen).sort().reverse();
  }, [entries]);

  // Unique categories for filter
  const categories = useMemo(() => {
    const seen = new Set<string>();
    entries.forEach((e) => {
      if (e.category?.trim()) seen.add(e.category.trim());
    });
    return Array.from(seen).sort();
  }, [entries]);

  const completedCount = entries.filter((e) => e.status === 'completed').length;
  const draftCount = entries.filter((e) => e.status === 'draft').length;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeEntry(deleteTarget.id);
      toast.success('Entry deleted.');
    } catch {
      toast.error('Delete failed.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const newId = await copyEntry(id);
      toast.success('Entry duplicated with new ID.');
      navigate(`/entries/${newId}/edit`);
    } catch {
      toast.error('Duplicate failed.');
    }
  };

  const handleExportWord = async (entry: LogbookEntry) => {
    setExportingId(entry.id);
    try {
      const result = await exportToWord(entry, settings);
      if (result.warning) toast(result.warning, { icon: '⚠️', duration: 6000 });
      toast.success(`Downloaded: ${result.filename}`);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Export failed.');
    } finally {
      setExportingId(null);
    }
  };

  const handleBackupCSV = () => {
    if (entries.length === 0) {
      toast.error('No entries to backup.');
      return;
    }
    exportEntriesToCSV(entries);
    toast.success('CSV backup downloaded.');
    setShowBackupMenu(false);
  };

  const handleBackupJSON = () => {
    if (entries.length === 0) {
      toast.error('No entries to backup.');
      return;
    }
    exportEntriesToJSON(entries);
    toast.success('JSON backup downloaded.');
    setShowBackupMenu(false);
  };

  const clearFilters = () => {
    setSearch('');
    setFilterMonth('');
    setFilterCategory('');
    setFilterStatus('');
    setDateFrom('');
    setDateTo('');
  };

  const hasActiveFilters = Boolean(search || filterMonth || filterCategory || filterStatus || dateFrom || dateTo);

  return (
    <PageWrapper
      maxWidth="6xl"
      title="Internship Logbook"
      subtitle={`Showing ${filtered.length} of ${entries.length} recorded entries`}
      action={
        <div className="flex items-center gap-2">
          {/* Backup dropdown */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              icon={<Download className="h-4 w-4 text-slate-500" />}
              onClick={() => setShowBackupMenu((v) => !v)}
            >
              Export All
            </Button>
            {showBackupMenu && (
              <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-2xl shadow-xl border border-slate-200/80 py-1.5 z-50 animate-in fade-in duration-100">
                <button
                  onClick={handleBackupCSV}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  <span>Download as CSV</span>
                </button>
                <button
                  onClick={handleBackupJSON}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
                >
                  <FileCode className="h-4 w-4 text-blue-600" />
                  <span>Download as JSON</span>
                </button>
              </div>
            )}
          </div>

          <Button
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 font-semibold"
            icon={<PlusCircle className="h-4 w-4" />}
            onClick={() => navigate('/entries/new')}
          >
            New Entry
          </Button>
        </div>
      }
    >
      {/* Controls Bar: Search & Status Pills */}
      <div className="space-y-3 mb-6">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search entries by title, notes, keywords or category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-9 py-2 rounded-xl border border-slate-200/90 bg-white text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 shadow-2xs transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* View Mode & Filter Toggle */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* View Mode Toggle */}
            <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/60">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                  viewMode === 'grid'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                  viewMode === 'list'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="List View"
              >
                <List className="h-4 w-4" />
              </button>
            </div>

            {/* Filter Toggle Button */}
            <Button
              variant={hasActiveFilters ? 'primary' : 'outline'}
              size="sm"
              icon={<Filter className="h-3.5 w-3.5" />}
              onClick={() => setShowFilters((v) => !v)}
              className="font-medium"
            >
              <span>Filters</span>
              {hasActiveFilters && (
                <span className="ml-1 w-2 h-2 rounded-full bg-white ring-2 ring-blue-600" />
              )}
            </Button>
          </div>
        </div>

        {/* Quick Filter Status Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-b border-slate-200/70 pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilterStatus('')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 flex items-center gap-1.5 ${
                filterStatus === ''
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <span>All Logs</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                filterStatus === '' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {entries.length}
              </span>
            </button>

            <button
              onClick={() => setFilterStatus('completed')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 flex items-center gap-1.5 ${
                filterStatus === 'completed'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Completed</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                filterStatus === 'completed' ? 'bg-blue-700 text-white' : 'bg-emerald-50 text-emerald-800'
              }`}>
                {completedCount}
              </span>
            </button>

            <button
              onClick={() => setFilterStatus('draft')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 flex items-center gap-1.5 ${
                filterStatus === 'draft'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Drafts</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                filterStatus === 'draft' ? 'bg-blue-700 text-white' : 'bg-amber-50 text-amber-900'
              }`}>
                {draftCount}
              </span>
            </button>
          </div>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset all filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Expanded Filter Drawer */}
      {showFilters && (
        <Card className="p-4 sm:p-5 mb-6 space-y-4 bg-slate-50/70 border-slate-200 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Detailed Filter Options</h4>
            <button onClick={() => setShowFilters(false)} className="text-slate-400 hover:text-slate-600 text-xs font-medium">
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">Filter by Month</label>
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 shadow-2xs"
              >
                <option value="">All months</option>
                {months.map((m) => {
                  const [y, mo] = m.split('-');
                  return (
                    <option key={m} value={m}>
                      {new Date(+y, +mo - 1).toLocaleDateString('en-MY', { year: 'numeric', month: 'long' })}
                    </option>
                  );
                })}
              </select>
            </div>

            {categories.length > 0 && (
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">Custom Category</label>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 shadow-2xs"
                >
                  <option value="">All categories</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">From Date</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 shadow-2xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 shadow-2xs"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Entry List / Grid */}
      {loadingEntries ? (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'}>
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-28 rounded-md" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="h-5 w-3/4 rounded-md" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-2/3 rounded-md" />
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={<BookOpen className="h-10 w-10" />}
            title={hasActiveFilters ? 'No entries match your search filters' : 'No entries recorded yet'}
            description={
              hasActiveFilters
                ? 'Try clearing some of your search terms or date filters.'
                : 'Click "New Entry" above to start logging your internship activities.'
            }
            action={
              !hasActiveFilters ? (
                <Button
                  onClick={() => navigate('/entries/new')}
                  icon={<PlusCircle className="h-4 w-4" />}
                >
                  Create New Entry
                </Button>
              ) : (
                <Button variant="ghost" onClick={clearFilters}>
                  Clear All Filters
                </Button>
              )
            }
          />
        </Card>
      ) : viewMode === 'grid' ? (
        /* Grid Card View */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((entry) => {
            const week = getInternshipWeek(entry.date, settings.internshipStart);
            const isDone = entry.status === 'completed';

            return (
              <Card
                key={entry.id}
                hoverEffect
                className="p-5 flex flex-col justify-between group cursor-pointer"
                onClick={() => navigate(`/entries/${entry.id}`)}
              >
                <div>
                  {/* Top Bar with Date & Status Badge */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDate(entry.date)}
                      </span>
                      {week && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          W{week}
                        </span>
                      )}
                    </div>

                    <Badge variant={isDone ? 'completed' : 'draft'}>
                      {isDone ? 'Completed' : 'Draft'}
                    </Badge>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1 mb-1.5">
                    {entry.title || '(Untitled Draft)'}
                  </h3>

                  {/* Category Pill */}
                  {entry.category && (
                    <span className="inline-block text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md mb-2">
                      {entry.category}
                    </span>
                  )}

                  {/* Summary Snippet */}
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed mb-4">
                    {entry.genActivities || entry.rawActivities || 'No notes written yet.'}
                  </p>
                </div>

                {/* Footer Toolbar */}
                <div
                  className="flex items-center justify-between gap-1.5 pt-3 border-t border-slate-100"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => navigate(`/entries/${entry.id}`)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title="View full report"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => navigate(`/entries/${entry.id}/edit`)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title="Edit entry"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDuplicate(entry.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title="Duplicate entry"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleExportWord(entry)}
                      disabled={exportingId === entry.id}
                      className="text-xs px-2.5 py-1 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-semibold flex items-center gap-1 transition-colors shadow-2xs disabled:opacity-50"
                      title="Export as Microsoft Word (.docx)"
                    >
                      <Download className="h-3 w-3 text-slate-500" />
                      <span>{exportingId === entry.id ? 'Exporting…' : 'Word'}</span>
                    </button>
                    <button
                      onClick={() => setDeleteTarget(entry)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        /* Compact List View */
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {filtered.map((entry) => {
            const week = getInternshipWeek(entry.date, settings.internshipStart);
            const isDone = entry.status === 'completed';

            return (
              <div
                key={entry.id}
                className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer group"
                onClick={() => navigate(`/entries/${entry.id}`)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-slate-500">{entry.date}</span>
                    {week && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                        W{week}
                      </span>
                    )}
                    <Badge variant={isDone ? 'completed' : 'draft'}>
                      {isDone ? 'Done' : 'Draft'}
                    </Badge>
                    {entry.category && (
                      <span className="text-[10px] font-medium text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded truncate max-w-[120px]">
                        {entry.category}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                    {entry.title || '(Untitled Draft)'}
                  </h3>
                </div>

                <div
                  className="flex items-center gap-2 flex-shrink-0 self-end sm:self-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => navigate(`/entries/${entry.id}`)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                    title="View"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => navigate(`/entries/${entry.id}/edit`)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleExportWord(entry)}
                    disabled={exportingId === entry.id}
                    className="text-xs px-2.5 py-1 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-semibold flex items-center gap-1 transition-colors shadow-2xs"
                  >
                    <Download className="h-3 w-3 text-slate-500" />
                    <span>Word</span>
                  </button>
                  <button
                    onClick={() => setDeleteTarget(entry)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Logbook Entry?"
        description={`"${deleteTarget?.title || 'This entry'}" recorded on ${deleteTarget ? formatDate(deleteTarget.date) : ''} will be permanently removed.`}
        confirmLabel="Delete Permanently"
        dangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PageWrapper>
  );
}
