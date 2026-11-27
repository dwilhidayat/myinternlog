import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  FileStack,
  FileDown,
  ImageIcon,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLogbook } from '../contexts/LogbookContext';
import {
  Card,
  Badge,
  Button,
  PageWrapper,
  Skeleton,
  EmptyState,
  ConfirmDialog,
  SegmentedControl,
} from '../components/ui';
import { CompileModal } from '../components/CompileModal';
import { exportToWord } from '../services/wordExportService';
import { exportToPdf } from '../services/pdfExportService';
import { formatDate, getInternshipWeek, exportEntriesToCSV, exportEntriesToJSON } from '../utils/helpers';
import type { LogbookEntry } from '../types';

export function LogbookPage() {
  const { entries, settings, loadingEntries, removeEntry, copyEntry } = useLogbook();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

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
  const [exportingWordId, setExportingWordId] = useState<string | null>(null);
  const [exportingPdfId, setExportingPdfId] = useState<string | null>(null);
  const [compileModalOpen, setCompileModalOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('compile') === 'true') {
      setCompileModalOpen(true);
    }
  }, [searchParams]);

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

  const months = useMemo(() => {
    const seen = new Set<string>();
    entries.forEach((e) => seen.add(e.date.slice(0, 7)));
    return Array.from(seen).sort().reverse();
  }, [entries]);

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
    setExportingWordId(entry.id);
    try {
      const result = await exportToWord(entry, settings);
      if (result.warning) toast(result.warning, { icon: '⚠️', duration: 6000 });
      toast.success(`Downloaded: ${result.filename}`);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Word export failed.');
    } finally {
      setExportingWordId(null);
    }
  };

  const handleExportPdf = async (entry: LogbookEntry) => {
    setExportingPdfId(entry.id);
    try {
      const result = await exportToPdf(entry, settings);
      if (result.warning) toast(result.warning, { icon: '⚠️', duration: 6000 });
      toast.success(`Downloaded: ${result.filename}`);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'PDF export failed.');
    } finally {
      setExportingPdfId(null);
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
      title="Logbook Archive"
      subtitle={`Showing ${filtered.length} of ${entries.length} recorded industrial training entries`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<FileStack className="h-4 w-4 text-[#1e3a5f]" />}
            onClick={() => setCompileModalOpen(true)}
            className="font-semibold"
          >
            Compile Word / PDF
          </Button>

          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              icon={<Download className="h-4 w-4 text-stone-500" />}
              onClick={() => setShowBackupMenu((v) => !v)}
            >
              Backup
            </Button>
            {showBackupMenu && (
              <div className="absolute right-0 mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-[#e2ddd3] py-1.5 z-50">
                <button
                  onClick={() => {
                    setShowBackupMenu(false);
                    setCompileModalOpen(true);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-[#faf8f4] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <FileStack className="h-4 w-4 text-[#1e3a5f]" />
                  <span>Compile Dossier (.docx / .pdf)</span>
                </button>
                <div className="my-1 border-t border-[#efece5]" />
                <button
                  onClick={handleBackupCSV}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-[#faf8f4] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                  <span>Download all as CSV</span>
                </button>
                <button
                  onClick={handleBackupJSON}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-[#faf8f4] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <FileCode className="h-4 w-4 text-stone-600" />
                  <span>Download all as JSON</span>
                </button>
              </div>
            )}
          </div>

          <Button
            size="sm"
            icon={<PlusCircle className="h-4 w-4" />}
            onClick={() => navigate('/entries/new')}
          >
            New Entry
          </Button>
        </div>
      }
    >
      {/* Controls Bar */}
      <div className="space-y-3 mb-6">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="text"
              placeholder="Search by title, notes, technical keywords, or category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-8 py-2 rounded-lg border border-[#dedad0] bg-white text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#1e3a5f] focus:ring-2 focus:ring-[#1e3a5f]/15 shadow-[0_1px_2px_rgba(28,25,23,0.03)] transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-0.5 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <SegmentedControl<'grid' | 'list'>
              size="sm"
              value={viewMode}
              onChange={(val) => setViewMode(val)}
              options={[
                { value: 'grid', label: '', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
                { value: 'list', label: '', icon: <List className="h-3.5 w-3.5" /> },
              ]}
            />

            <Button
              variant={hasActiveFilters ? 'primary' : 'outline'}
              size="sm"
              icon={<Filter className="h-3.5 w-3.5" />}
              onClick={() => setShowFilters((v) => !v)}
            >
              <span>Filters</span>
              {hasActiveFilters && (
                <span className="ml-0.5 w-1.5 h-1.5 rounded-full bg-[#e8c589]" />
              )}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-b border-[#e7e4dc] pb-3.5">
          <SegmentedControl<'' | 'completed' | 'draft'>
            size="md"
            value={filterStatus}
            onChange={(val) => setFilterStatus(val)}
            options={[
              { value: '', label: 'All Logs', count: entries.length },
              {
                value: 'completed',
                label: 'Completed',
                count: completedCount,
                icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />,
              },
              {
                value: 'draft',
                label: 'Drafts',
                count: draftCount,
                icon: <Clock className="h-3.5 w-3.5 text-amber-600" />,
              },
            ]}
          />

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-xs font-medium text-stone-500 hover:text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset all filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Expanded Filter Drawer */}
      {showFilters && (
        <Card className="p-4 sm:p-5 mb-6 space-y-4 bg-[#faf9f6]">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#ece8df]">
            <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#152232]">
              Filter Criteria
            </h4>
            <button
              onClick={() => setShowFilters(false)}
              className="text-stone-500 hover:text-[#152232] text-xs font-medium cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
            <div>
              <label className="text-xs font-semibold text-stone-600 block mb-1.5">Calendar Month</label>
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="w-full rounded-lg border border-[#dedad0] bg-white px-3 py-2 text-xs font-medium text-stone-800 outline-none focus:border-[#1e3a5f]"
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
                <label className="text-xs font-semibold text-stone-600 block mb-1.5">Category</label>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#dedad0] bg-white px-3 py-2 text-xs font-medium text-stone-800 outline-none focus:border-[#1e3a5f]"
                >
                  <option value="">All categories</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-stone-600 block mb-1.5">From Date</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-lg border border-[#dedad0] bg-white px-3 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-[#1e3a5f]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 block mb-1.5">To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-lg border border-[#dedad0] bg-white px-3 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-[#1e3a5f]"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Entry Collection */}
      {loadingEntries ? (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'}>
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-28 rounded-md" />
                <Skeleton className="h-5 w-20 rounded-md" />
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
            icon={<BookOpen className="h-7 w-7" />}
            title={hasActiveFilters ? 'No entries match your filters' : 'No entries recorded yet'}
            description={
              hasActiveFilters
                ? 'Try clearing your search terms or adjusting the date criteria.'
                : 'Click "New Entry" above to begin recording your internship activities.'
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
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-mono font-medium text-stone-500 flex items-center gap-1.5 truncate">
                        <Calendar className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                        {formatDate(entry.date)}
                      </span>
                      {week !== null && (
                        <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#eef2f7] text-[#1e3a5f] shrink-0">
                          W{week}
                        </span>
                      )}
                    </div>

                    <Badge variant={isDone ? 'completed' : 'draft'}>
                      {isDone ? 'Completed' : 'Draft'}
                    </Badge>
                  </div>

                  <h3 className="text-[15px] font-semibold text-[#152232] group-hover:text-[#1e3a5f] transition-colors line-clamp-1 mb-1.5">
                    {entry.title || '(Untitled Draft)'}
                  </h3>

                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    {entry.category && (
                      <span className="inline-block text-[10px] font-medium text-stone-700 bg-[#f3f0e9] border border-[#e7e4dc] px-2 py-0.5 rounded">
                        {entry.category}
                      </span>
                    )}
                    {entry.images.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-stone-500 bg-[#faf9f6] border border-[#e7e4dc] px-1.5 py-0.5 rounded">
                        <ImageIcon className="h-2.5 w-2.5" />
                        {entry.images.length}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-stone-600 line-clamp-3 leading-relaxed mb-4">
                    {entry.genActivities || entry.rawActivities || 'No notes written yet.'}
                  </p>
                </div>

                {/* Footer Toolbar */}
                <div
                  className="flex items-center justify-between gap-1.5 pt-3 border-t border-[#efece5]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => navigate(`/entries/${entry.id}`)}
                      className="p-1.5 rounded-md text-stone-400 hover:text-[#152232] hover:bg-[#efece5] transition-colors cursor-pointer"
                      title="View full report"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => navigate(`/entries/${entry.id}/edit`)}
                      className="p-1.5 rounded-md text-stone-400 hover:text-[#152232] hover:bg-[#efece5] transition-colors cursor-pointer"
                      title="Edit entry"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDuplicate(entry.id)}
                      className="p-1.5 rounded-md text-stone-400 hover:text-[#152232] hover:bg-[#efece5] transition-colors cursor-pointer"
                      title="Duplicate entry"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleExportWord(entry)}
                      disabled={exportingWordId === entry.id}
                      className="text-[11px] px-2 py-1 rounded-md bg-white border border-[#dedad0] text-stone-700 hover:bg-[#faf8f4] hover:text-[#152232] font-semibold flex items-center gap-1 transition-all btn-tactile-white disabled:opacity-50 cursor-pointer"
                      title="Export as Word (.docx)"
                    >
                      <Download className="h-3 w-3 text-[#1e3a5f]" />
                      <span>{exportingWordId === entry.id ? '…' : 'Word'}</span>
                    </button>
                    <button
                      onClick={() => handleExportPdf(entry)}
                      disabled={exportingPdfId === entry.id}
                      className="text-[11px] px-2 py-1 rounded-md bg-[#152232] text-white hover:bg-[#1e3a5f] font-semibold flex items-center gap-1 transition-all btn-tactile disabled:opacity-50 cursor-pointer"
                      title="Export as PDF (.pdf) — matches Word layout"
                    >
                      <FileDown className="h-3 w-3" />
                      <span>{exportingPdfId === entry.id ? '…' : 'PDF'}</span>
                    </button>
                    <button
                      onClick={() => setDeleteTarget(entry)}
                      className="p-1.5 rounded-md text-stone-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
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
        <Card className="divide-y divide-[#efece5] overflow-hidden">
          {filtered.map((entry) => {
            const week = getInternshipWeek(entry.date, settings.internshipStart);
            const isDone = entry.status === 'completed';

            return (
              <div
                key={entry.id}
                className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#faf8f4] transition-colors cursor-pointer group"
                onClick={() => navigate(`/entries/${entry.id}`)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-medium text-stone-500">{entry.date}</span>
                    {week !== null && (
                      <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#eef2f7] text-[#1e3a5f]">
                        W{week}
                      </span>
                    )}
                    <Badge variant={isDone ? 'completed' : 'draft'}>
                      {isDone ? 'Done' : 'Draft'}
                    </Badge>
                    {entry.category && (
                      <span className="text-[10px] font-medium text-stone-700 bg-[#f3f0e9] border border-[#e7e4dc] px-1.5 py-0.5 rounded truncate max-w-[140px]">
                        {entry.category}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-[#152232] group-hover:text-[#1e3a5f] transition-colors truncate">
                    {entry.title || '(Untitled Draft)'}
                  </h3>
                </div>

                <div
                  className="flex items-center gap-1.5 flex-shrink-0 self-end sm:self-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => navigate(`/entries/${entry.id}`)}
                    className="p-1.5 rounded-md text-stone-400 hover:text-[#152232] hover:bg-[#efece5] transition-colors cursor-pointer"
                    title="View"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => navigate(`/entries/${entry.id}/edit`)}
                    className="p-1.5 rounded-md text-stone-400 hover:text-[#152232] hover:bg-[#efece5] transition-colors cursor-pointer"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleExportWord(entry)}
                    disabled={exportingWordId === entry.id}
                    className="text-[11px] px-2 py-1 rounded-md bg-white border border-[#dedad0] text-stone-700 hover:bg-[#faf8f4] font-semibold flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <Download className="h-3 w-3 text-[#1e3a5f]" />
                    <span>Word</span>
                  </button>
                  <button
                    onClick={() => handleExportPdf(entry)}
                    disabled={exportingPdfId === entry.id}
                    className="text-[11px] px-2 py-1 rounded-md bg-[#152232] text-white hover:bg-[#1e3a5f] font-semibold flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <FileDown className="h-3 w-3" />
                    <span>PDF</span>
                  </button>
                  <button
                    onClick={() => setDeleteTarget(entry)}
                    className="p-1.5 rounded-md text-stone-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Logbook Entry?"
        description={`"${deleteTarget?.title || 'This entry'}" recorded on ${deleteTarget ? formatDate(deleteTarget.date) : ''} will be permanently removed.`}
        confirmLabel="Delete Permanently"
        dangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <CompileModal
        open={compileModalOpen}
        onClose={() => setCompileModalOpen(false)}
        entries={entries}
        settings={settings}
        userEmail={user?.email || undefined}
        defaultTargetMonth={filterMonth || undefined}
      />
    </PageWrapper>
  );
}
