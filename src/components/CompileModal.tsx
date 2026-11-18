import { useState, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import {
  FileStack,
  Calendar,
  CalendarDays,
  CalendarRange,
  BookOpen,
  CheckCircle2,
  X,
  Download,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { Button, SegmentedControl } from './ui';
import type { LogbookEntry, UserSettings } from '../types';
import { compileEntriesToWord, type CompileOptions } from '../services/wordExportService';
import { getInternshipWeek } from '../utils/helpers';

interface CompileModalProps {
  open: boolean;
  onClose: () => void;
  entries: LogbookEntry[];
  settings: UserSettings;
  userEmail?: string;
  defaultScope?: 'all' | 'month' | 'week' | 'range';
  defaultTargetMonth?: string;
  defaultTargetWeek?: number;
}

export function CompileModal({
  open,
  onClose,
  entries,
  settings,
  userEmail,
  defaultScope = 'month',
  defaultTargetMonth,
  defaultTargetWeek,
}: CompileModalProps) {
  const [scope, setScope] = useState<'all' | 'month' | 'week' | 'range'>(defaultScope);
  const [targetMonth, setTargetMonth] = useState<string>(() => {
    if (defaultTargetMonth) return defaultTargetMonth;
    // Default to most recent month in entries or current month
    if (entries.length > 0) {
      const dates = entries.map((e) => e.date).sort().reverse();
      return dates[0].slice(0, 7);
    }
    return new Date().toISOString().slice(0, 7);
  });
  const [targetWeek, setTargetWeek] = useState<number>(() => {
    if (defaultTargetWeek !== undefined) return defaultTargetWeek;
    // Default to latest week
    if (entries.length > 0 && settings.internshipStart) {
      const dates = entries.map((e) => e.date).sort().reverse();
      const latestWeek = getInternshipWeek(dates[0], settings.internshipStart);
      if (latestWeek) return latestWeek;
    }
    return 1;
  });
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState<'completed_only' | 'all'>('completed_only');
  const [includeCoverPage, setIncludeCoverPage] = useState(true);
  const [includePhotos, setIncludePhotos] = useState(true);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [compiling, setCompiling] = useState(false);

  // Available unique months with counts
  const availableMonths = useMemo(() => {
    const monthCounts = new Map<string, number>();
    for (const e of entries) {
      const m = e.date.slice(0, 7);
      monthCounts.set(m, (monthCounts.get(m) || 0) + 1);
    }
    return Array.from(monthCounts.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([m, count]) => {
        const [y, mo] = m.split('-');
        const label = new Date(+y, +mo - 1).toLocaleDateString('en-MY', {
          month: 'long',
          year: 'numeric',
        });
        return { value: m, label: `${label} (${count} ${count === 1 ? 'entry' : 'entries'})` };
      });
  }, [entries]);

  // Available weeks with counts
  const availableWeeks = useMemo(() => {
    const weekCounts = new Map<number, number>();
    for (const e of entries) {
      const w = getInternshipWeek(e.date, settings.internshipStart);
      if (w !== null) {
        weekCounts.set(w, (weekCounts.get(w) || 0) + 1);
      }
    }
    return Array.from(weekCounts.entries())
      .sort(([a], [b]) => a - b)
      .map(([w, count]) => ({
        value: w,
        label: `Week ${w} (${count} ${count === 1 ? 'entry' : 'entries'})`,
      }));
  }, [entries, settings.internshipStart]);

  // Calculate matching entries in real-time
  const matchingEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (statusFilter === 'completed_only' && entry.status !== 'completed') {
        return false;
      }
      if (scope === 'month' && targetMonth) {
        if (!entry.date.startsWith(targetMonth)) return false;
      } else if (scope === 'week' && targetWeek !== undefined) {
        const w = getInternshipWeek(entry.date, settings.internshipStart);
        if (w !== targetWeek) return false;
      } else if (scope === 'range') {
        if (dateFrom && entry.date < dateFrom) return false;
        if (dateTo && entry.date > dateTo) return false;
      }
      return true;
    });
  }, [entries, scope, targetMonth, targetWeek, dateFrom, dateTo, statusFilter, settings.internshipStart]);

  if (!open) return null;

  const handleCompile = async () => {
    if (matchingEntries.length === 0) {
      toast.error('No entries match your selection to compile.');
      return;
    }

    setCompiling(true);
    try {
      const options: CompileOptions = {
        scope,
        targetMonth,
        targetWeek,
        dateFrom,
        dateTo,
        statusFilter,
        includeCoverPage,
        includePhotos,
        sortOrder,
        studentName: userEmail ? userEmail.split('@')[0] : 'Student Trainee',
      };

      const result = await compileEntriesToWord(entries, settings, options);
      if (result.warning) {
        toast(result.warning, { icon: '⚠️', duration: 5000 });
      }
      toast.success(`Downloaded compiled dossier: ${result.filename} (${result.totalEntries} entries)`);
      onClose();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to compile Word document.');
    } finally {
      setCompiling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shadow-xs">
              <FileStack className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Compile Logbook Dossier
              </h2>
              <p className="text-xs text-slate-500">
                Generate a multi-page Word (.docx) file with 1 page per entry
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Scope Selector */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 font-mono">
              Compilation Scope
            </label>
            <SegmentedControl<'all' | 'month' | 'week' | 'range'>
              size="md"
              className="w-full justify-between"
              value={scope}
              onChange={(val) => setScope(val)}
              options={[
                { value: 'month', label: 'One Month', icon: <Calendar className="h-3.5 w-3.5" /> },
                { value: 'week', label: 'One Week', icon: <CalendarDays className="h-3.5 w-3.5" /> },
                { value: 'all', label: 'All Months', icon: <BookOpen className="h-3.5 w-3.5" /> },
                { value: 'range', label: 'Date Range', icon: <CalendarRange className="h-3.5 w-3.5" /> },
              ]}
            />
          </div>

          {/* Conditional Sub-selector based on Scope */}
          {scope === 'month' && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Select Calendar Month to Compile
              </label>
              {availableMonths.length > 0 ? (
                <select
                  value={targetMonth}
                  onChange={(e) => setTargetMonth(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-slate-800 shadow-2xs"
                >
                  {availableMonths.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-slate-400 italic">No recorded months available yet.</p>
              )}
            </div>
          )}

          {scope === 'week' && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Select Internship Week to Compile
              </label>
              {availableWeeks.length > 0 ? (
                <select
                  value={targetWeek}
                  onChange={(e) => setTargetWeek(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-slate-800 shadow-2xs"
                >
                  {availableWeeks.map((w) => (
                    <option key={w.value} value={w.value}>
                      {w.label}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-slate-400 italic">
                  No week entries calculated yet. Ensure internship start date is configured in Settings.
                </p>
              )}
            </div>
          )}

          {scope === 'range' && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">From Date</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-800 shadow-2xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">To Date</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-800 shadow-2xs"
                />
              </div>
            </div>
          )}

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 font-mono">
              Status Filter
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatusFilter('completed_only')}
                className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                  statusFilter === 'completed_only'
                    ? 'border-slate-800 bg-slate-50 ring-1 ring-slate-800'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Completed Only</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Official logs ready for supervisor review
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'border-slate-800 bg-slate-50 ring-1 ring-slate-800'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <FileText className="h-3.5 w-3.5 text-amber-600" />
                  <span>Include Drafts</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Includes in-progress drafts
                </p>
              </button>
            </div>
          </div>

          {/* Formatting Options */}
          <div className="space-y-2 pt-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 font-mono">
              Document Structure & Format
            </label>
            <div className="space-y-1.5 bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeCoverPage}
                  onChange={(e) => setIncludeCoverPage(e.target.checked)}
                  className="rounded text-slate-900 focus:ring-slate-900"
                />
                <span className="font-medium text-slate-800">
                  Include formal university cover page
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includePhotos}
                  onChange={(e) => setIncludePhotos(e.target.checked)}
                  className="rounded text-slate-900 focus:ring-slate-900"
                />
                <span className="font-medium text-slate-800">
                  Include selected activity evidence photos
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sortOrder === 'asc'}
                  onChange={(e) => setSortOrder(e.target.checked ? 'asc' : 'desc')}
                  className="rounded text-slate-900 focus:ring-slate-900"
                />
                <span className="font-medium text-slate-800">
                  Sort chronologically (Day 1 $\to$ Latest, standard submission order)
                </span>
              </label>
            </div>
          </div>

          {/* Compilation Summary & Matching Count */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Matching Daily Entries:</span>
              <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">
                {matchingEntries.length} {matchingEntries.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Estimated Document Length:</span>
              <span className="font-mono tabular-nums">
                ~{matchingEntries.length + (includeCoverPage ? 1 : 0)} A4 pages (1 page per entry)
              </span>
            </div>

            {matchingEntries.length === 0 && (
              <p className="text-rose-600 text-[11px] font-semibold flex items-center gap-1 pt-1">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>No entries match the chosen scope and status filter.</span>
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={compiling}>
            Cancel
          </Button>

          <Button
            variant="primary"
            size="md"
            className="bg-slate-900 hover:bg-slate-800 text-white font-semibold btn-tactile"
            icon={<Download className="h-4 w-4" />}
            onClick={handleCompile}
            loading={compiling}
            disabled={matchingEntries.length === 0 || compiling}
          >
            {compiling ? 'Compiling Word Document…' : `Download Compiled Word (${matchingEntries.length} Pages)`}
          </Button>
        </div>
      </div>
    </div>
  );
}
