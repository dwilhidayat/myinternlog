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
  FileDown,
} from 'lucide-react';
import { Button, SegmentedControl } from './ui';
import type { LogbookEntry, UserSettings } from '../types';
import { compileEntriesToWord, type CompileOptions } from '../services/wordExportService';
import { compileEntriesToPdf } from '../services/pdfExportService';
import { getInternshipWeek } from '../utils/helpers';

type ExportFormat = 'pdf' | 'docx' | 'both';

interface CompileModalProps {
  open: boolean;
  onClose: () => void;
  entries: LogbookEntry[];
  settings: UserSettings;
  userEmail?: string;
  defaultScope?: 'all' | 'month' | 'week' | 'range';
  defaultTargetMonth?: string;
  defaultTargetWeek?: number;
  defaultFormat?: ExportFormat;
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
  defaultFormat = 'pdf',
}: CompileModalProps) {
  const [exportFormat, setExportFormat] = useState<ExportFormat>(defaultFormat);
  const [scope, setScope] = useState<'all' | 'month' | 'week' | 'range'>(defaultScope);
  const [targetMonth, setTargetMonth] = useState<string>(() => {
    if (defaultTargetMonth) return defaultTargetMonth;
    if (entries.length > 0) {
      const dates = entries.map((e) => e.date).sort().reverse();
      return dates[0].slice(0, 7);
    }
    return new Date().toISOString().slice(0, 7);
  });
  const [targetWeek, setTargetWeek] = useState<number>(() => {
    if (defaultTargetWeek !== undefined) return defaultTargetWeek;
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

      if (exportFormat === 'pdf') {
        const res = await compileEntriesToPdf(entries, settings, options);
        if (res.warning) toast(res.warning, { icon: '⚠️', duration: 5000 });
        toast.success(`Downloaded PDF dossier: ${res.filename} (${res.totalEntries} entries)`);
      } else if (exportFormat === 'docx') {
        const res = await compileEntriesToWord(entries, settings, options);
        if (res.warning) toast(res.warning, { icon: '⚠️', duration: 5000 });
        toast.success(`Downloaded Word dossier: ${res.filename} (${res.totalEntries} entries)`);
      } else {
        const [wordRes, pdfRes] = await Promise.all([
          compileEntriesToWord(entries, settings, options),
          compileEntriesToPdf(entries, settings, options),
        ]);
        const warn = wordRes.warning || pdfRes.warning;
        if (warn) toast(warn, { icon: '⚠️', duration: 5000 });
        toast.success(`Downloaded Word & PDF dossiers (${wordRes.totalEntries} entries each)`);
      }
      onClose();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to compile document.');
    } finally {
      setCompiling(false);
    }
  };

  const buttonLabel =
    exportFormat === 'pdf'
      ? `Download PDF (${matchingEntries.length} ${matchingEntries.length === 1 ? 'Entry' : 'Entries'})`
      : exportFormat === 'docx'
      ? `Download Word (${matchingEntries.length} ${matchingEntries.length === 1 ? 'Entry' : 'Entries'})`
      : `Download Word + PDF (${matchingEntries.length})`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1722]/55 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#e2ddd3] max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#faf9f6] border-b border-[#ece8df] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#152232] text-[#f6f4ef] flex items-center justify-center shadow-xs">
              <FileStack className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#152232] leading-tight">
                Compile Logbook Dossier
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Identical A4 layout in both Word (.docx) and PDF (.pdf) — 1 page per entry
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-[#efece5] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Output Format Selector */}
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1.5 font-mono">
              File Format (Identical A4 Layout)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'pdf' as const, title: 'PDF (.pdf)', desc: 'Ready to submit', icon: FileDown },
                { id: 'docx' as const, title: 'Word (.docx)', desc: 'Editable copy', icon: FileText },
                { id: 'both' as const, title: 'Both Files', desc: 'Word + PDF', icon: FileStack },
              ].map(({ id, title, desc, icon: Icon }) => {
                const active = exportFormat === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setExportFormat(id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#1e3a5f] bg-[#f2f5f9] ring-1 ring-[#1e3a5f]'
                        : 'border-[#e5e1d8] bg-white hover:bg-[#faf8f4] text-stone-600'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-[#152232]">
                      <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#1e3a5f]' : 'text-stone-400'}`} />
                      <span>{title}</span>
                    </div>
                    <p className="text-[10px] text-stone-500 mt-0.5">{desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scope Selector */}
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1.5 font-mono">
              Compilation Scope
            </label>
            <SegmentedControl<'all' | 'month' | 'week' | 'range'>
              size="md"
              className="w-full justify-between"
              value={scope}
              onChange={(val) => setScope(val)}
              options={[
                { value: 'month', label: 'Month', icon: <Calendar className="h-3.5 w-3.5" /> },
                { value: 'week', label: 'Week', icon: <CalendarDays className="h-3.5 w-3.5" /> },
                { value: 'all', label: 'All', icon: <BookOpen className="h-3.5 w-3.5" /> },
                { value: 'range', label: 'Range', icon: <CalendarRange className="h-3.5 w-3.5" /> },
              ]}
            />
          </div>

          {/* Conditional Sub-selector based on Scope */}
          {scope === 'month' && (
            <div className="p-3.5 rounded-xl bg-[#faf9f6] border border-[#e7e4dc] space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700">
                Select Calendar Month to Compile
              </label>
              {availableMonths.length > 0 ? (
                <select
                  value={targetMonth}
                  onChange={(e) => setTargetMonth(e.target.value)}
                  className="w-full rounded-lg border border-[#dedad0] bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none focus:border-[#1e3a5f]"
                >
                  {availableMonths.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-stone-400 italic">No recorded months available yet.</p>
              )}
            </div>
          )}

          {scope === 'week' && (
            <div className="p-3.5 rounded-xl bg-[#faf9f6] border border-[#e7e4dc] space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700">
                Select Internship Week to Compile
              </label>
              {availableWeeks.length > 0 ? (
                <select
                  value={targetWeek}
                  onChange={(e) => setTargetWeek(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#dedad0] bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none focus:border-[#1e3a5f]"
                >
                  {availableWeeks.map((w) => (
                    <option key={w.value} value={w.value}>
                      {w.label}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-stone-400 italic">
                  No week entries calculated yet. Ensure internship start date is configured in Settings.
                </p>
              )}
            </div>
          )}

          {scope === 'range' && (
            <div className="p-3.5 rounded-xl bg-[#faf9f6] border border-[#e7e4dc] grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">From Date</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full rounded-lg border border-[#dedad0] bg-white px-2.5 py-1.5 text-xs text-stone-900 outline-none focus:border-[#1e3a5f]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">To Date</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full rounded-lg border border-[#dedad0] bg-white px-2.5 py-1.5 text-xs text-stone-900 outline-none focus:border-[#1e3a5f]"
                />
              </div>
            </div>
          )}

          {/* Status Filter */}
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1.5 font-mono">
              Status Filter
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatusFilter('completed_only')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  statusFilter === 'completed_only'
                    ? 'border-[#1e3a5f] bg-[#f2f5f9] ring-1 ring-[#1e3a5f]'
                    : 'border-[#e5e1d8] bg-white hover:bg-[#faf8f4] text-stone-600'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold text-[#152232]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Completed Only</span>
                </div>
                <p className="text-[10px] text-stone-500 mt-0.5">
                  Official logs ready for supervisor review
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'border-[#1e3a5f] bg-[#f2f5f9] ring-1 ring-[#1e3a5f]'
                    : 'border-[#e5e1d8] bg-white hover:bg-[#faf8f4] text-stone-600'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold text-[#152232]">
                  <FileText className="h-3.5 w-3.5 text-amber-600" />
                  <span>Include Drafts</span>
                </div>
                <p className="text-[10px] text-stone-500 mt-0.5">
                  Includes in-progress drafts
                </p>
              </button>
            </div>
          </div>

          {/* Structure Options */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 font-mono">
              Document Structure
            </label>
            <div className="space-y-2 bg-[#faf9f6] p-3.5 rounded-xl border border-[#e7e4dc]">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeCoverPage}
                  onChange={(e) => setIncludeCoverPage(e.target.checked)}
                  className="rounded accent-[#1e3a5f]"
                />
                <span className="font-medium text-stone-800">
                  Include formal university cover page
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includePhotos}
                  onChange={(e) => setIncludePhotos(e.target.checked)}
                  className="rounded accent-[#1e3a5f]"
                />
                <span className="font-medium text-stone-800">
                  Include selected activity evidence photos
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sortOrder === 'asc'}
                  onChange={(e) => setSortOrder(e.target.checked ? 'asc' : 'desc')}
                  className="rounded accent-[#1e3a5f]"
                />
                <span className="font-medium text-stone-800">
                  Sort chronologically (Day 1 → Latest, standard submission order)
                </span>
              </label>
            </div>
          </div>

          {/* Summary Box */}
          <div className="p-3.5 rounded-xl border border-[#e2ddd3] bg-white space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-stone-700">Matching Daily Entries:</span>
              <span className="font-mono font-bold text-[#152232] text-sm tabular-nums">
                {matchingEntries.length} {matchingEntries.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-stone-500">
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

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#faf9f6] border-t border-[#ece8df] flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={compiling}>
            Cancel
          </Button>

          <Button
            variant="primary"
            size="md"
            icon={<Download className="h-4 w-4" />}
            onClick={handleCompile}
            loading={compiling}
            disabled={matchingEntries.length === 0 || compiling}
          >
            {compiling ? 'Compiling Dossier…' : buttonLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
