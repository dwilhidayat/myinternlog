import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Search, Filter, Download, Edit, Trash2, Copy, Eye, ChevronDown, BookOpen,
  FileSpreadsheet, FileCode
} from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import {
  Card, Badge, Button, Input, PageWrapper, Spinner, EmptyState, ConfirmDialog
} from '../components/ui';
import { exportToWord } from '../services/wordExportService';
import { formatDate, getInternshipWeek, truncate, exportEntriesToCSV, exportEntriesToJSON } from '../utils/helpers';
import type { LogbookEntry } from '../types';

export function LogbookPage() {
  const { entries, settings, loadingEntries, removeEntry, copyEntry } = useLogbook();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showBackupMenu, setShowBackupMenu] = useState(false);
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
      title="My Logbook"
      subtitle={`${filtered.length} of ${entries.length} entries`}
      action={
        <div className="flex items-center gap-2">
          {/* Backup menu */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() => setShowBackupMenu((v) => !v)}
            >
              Backup
            </Button>
            {showBackupMenu && (
              <div className="absolute right-0 mt-1 w-44 bg-white rounded-lg shadow-lg border border-navy-100 py-1 z-50">
                <button
                  onClick={handleBackupCSV}
                  className="w-full text-left px-3 py-2 text-xs text-navy-700 hover:bg-navy-50 flex items-center gap-2"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  Export All as CSV
                </button>
                <button
                  onClick={handleBackupJSON}
                  className="w-full text-left px-3 py-2 text-xs text-navy-700 hover:bg-navy-50 flex items-center gap-2"
                >
                  <FileCode className="h-4 w-4 text-blue-600" />
                  Export All as JSON
                </button>
              </div>
            )}
          </div>
          <Button size="sm" onClick={() => navigate('/entries/new')}>
            + New Entry
          </Button>
        </div>
      }
    >
      {/* Search Bar */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400" />
        <input
          type="text"
          placeholder="Search entries by title, notes, or category…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 rounded-lg border border-navy-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
        />
      </div>

      {/* Filter Toggle */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => setShowFilters((v) => !v)}
          className="flex items-center gap-2 text-sm text-navy-600 hover:text-navy-800 transition-colors"
        >
          <Filter className="h-4 w-4" />
          Filter options
          {hasActiveFilters && (
            <span className="bg-blue-100 text-blue-700 text-xs px-1.5 py-0.2 rounded-full font-medium">
              Active
            </span>
          )}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
        </button>

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-xs text-navy-500 hover:text-navy-800 underline"
          >
            Clear all filters
          </button>
        )}
      </div>

      {showFilters && (
        <Card className="p-4 mb-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-navy-600 block mb-1">Month</label>
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="w-full rounded-lg border border-navy-200 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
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
            <div>
              <label className="text-xs font-medium text-navy-600 block mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full rounded-lg border border-navy-200 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="">All</option>
                <option value="completed">Completed</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          {categories.length > 0 && (
            <div>
              <label className="text-xs font-medium text-navy-600 block mb-1">Custom Category</label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full rounded-lg border border-navy-200 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="">All categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input label="From date" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <Input label="To date" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
        </Card>
      )}

      {/* Entry List */}
      {loadingEntries ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-10 w-10" />}
          title={hasActiveFilters ? 'No entries match your search' : 'No entries yet'}
          description={hasActiveFilters ? 'Try adjusting your search terms or filters.' : 'Record your daily internship activities.'}
          action={
            !hasActiveFilters ? (
              <Button onClick={() => navigate('/entries/new')}>New Entry</Button>
            ) : (
              <Button variant="ghost" onClick={clearFilters}>Clear filters</Button>
            )
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((entry) => {
            const week = getInternshipWeek(entry.date, settings.internshipStart);
            return (
              <Card key={entry.id} className="p-3.5 hover:border-navy-200 transition-colors">
                {/* Header row */}
                <div
                  className="flex items-start justify-between gap-2 cursor-pointer"
                  onClick={() => navigate(`/entries/${entry.id}`)}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900 truncate">
                      {entry.title || '(Untitled Draft)'}
                    </p>
                    <p className="text-xs text-navy-500 mt-0.5">
                      {formatDate(entry.date)}
                      {week ? ` · Week ${week}` : ''}
                      {entry.category ? ` · ${entry.category}` : ''}
                    </p>
                    {(entry.genActivities || entry.rawActivities) && (
                      <p className="text-xs text-navy-600 mt-1.5 line-clamp-2">
                        {truncate(entry.genActivities || entry.rawActivities, 130)}
                      </p>
                    )}
                  </div>
                  <Badge variant={entry.status === 'completed' ? 'completed' : 'draft'}>
                    {entry.status === 'completed' ? 'Done' : 'Draft'}
                  </Badge>
                </div>

                {/* Actions toolbar */}
                <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2.5 border-t border-navy-50">
                  <button
                    onClick={() => navigate(`/entries/${entry.id}`)}
                    className="text-xs px-2.5 py-1 rounded-md bg-navy-50 text-navy-700 hover:bg-navy-100 flex items-center gap-1 font-medium transition-colors"
                  >
                    <Eye className="h-3 w-3" /> View
                  </button>
                  <button
                    onClick={() => navigate(`/entries/${entry.id}/edit`)}
                    className="text-xs px-2.5 py-1 rounded-md bg-navy-50 text-navy-700 hover:bg-navy-100 flex items-center gap-1 font-medium transition-colors"
                  >
                    <Edit className="h-3 w-3" /> Edit
                  </button>
                  <button
                    onClick={() => handleDuplicate(entry.id)}
                    className="text-xs px-2.5 py-1 rounded-md bg-navy-50 text-navy-700 hover:bg-navy-100 flex items-center gap-1 font-medium transition-colors"
                  >
                    <Copy className="h-3 w-3" /> Duplicate
                  </button>
                  <button
                    onClick={() => handleExportWord(entry)}
                    disabled={exportingId === entry.id}
                    className="text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center gap-1 font-medium transition-colors disabled:opacity-50"
                  >
                    <Download className="h-3 w-3" />
                    {exportingId === entry.id ? 'Exporting…' : 'Word (.docx)'}
                  </button>
                  <button
                    onClick={() => setDeleteTarget(entry)}
                    className="text-xs px-2.5 py-1 rounded-md bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-1 font-medium transition-colors ml-auto"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Logbook Entry?"
        description={`"${deleteTarget?.title || 'This entry'}" on ${deleteTarget ? formatDate(deleteTarget.date) : ''} will be permanently removed.`}
        confirmLabel="Delete"
        dangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PageWrapper>
  );
}
