import { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Flame,
  Check,
  Clock,
  PlusCircle,
  AlertCircle,
  CalendarDays,
  CalendarRange,
} from 'lucide-react';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  format,
  isSameMonth,
  isWeekend,
} from 'date-fns';
import { Card, Button } from './ui';
import type { LogbookEntry } from '../types';
import { getInternshipWeek, todayISO } from '../utils/helpers';

interface AttendanceCalendarProps {
  entries: LogbookEntry[];
  internshipStart?: string;
  internshipEnd?: string;
  streak: number;
  onSelectDate: (dateIso: string) => void;
  onSelectEntry: (entryId: string) => void;
}

export function AttendanceCalendar({
  entries,
  internshipStart,
  streak,
  onSelectDate,
  onSelectEntry,
}: AttendanceCalendarProps) {
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  const todayStr = todayISO();

  // O(1) entry lookup map
  const entriesByDate = useMemo(() => {
    const map = new Map<string, LogbookEntry>();
    for (const e of entries) {
      map.set(e.date, e);
    }
    return map;
  }, [entries]);

  // Navigation handlers
  const handlePrev = () => {
    if (viewMode === 'month') {
      setCurrentDate((prev) => subMonths(prev, 1));
    } else {
      setCurrentDate((prev) => subWeeks(prev, 1));
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      setCurrentDate((prev) => addMonths(prev, 1));
    } else {
      setCurrentDate((prev) => addWeeks(prev, 1));
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // ─── Month View Computations ────────────────────────────────────────────────
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = useMemo(
    () => eachDayOfInterval({ start: calStart, end: calEnd }),
    [calStart, calEnd]
  );

  // Missing workdays in the currently selected month
  const missingWorkdaysInMonth = useMemo(() => {
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    return daysInMonth.filter((d) => {
      const iso = format(d, 'yyyy-MM-dd');
      if (iso > todayStr) return false; // future day
      if (isWeekend(d)) return false; // weekend
      if (internshipStart && iso < internshipStart) return false; // before internship started
      return !entriesByDate.has(iso);
    });
  }, [monthStart, monthEnd, todayStr, internshipStart, entriesByDate]);

  // ─── Week View Computations ─────────────────────────────────────────────────
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const currentWeekDays = useMemo(() => {
    return [0, 1, 2, 3, 4].map((offset) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + offset);
      const iso = format(d, 'yyyy-MM-dd');
      const entry = entriesByDate.get(iso);
      const isPastOrToday = iso <= todayStr;
      const isMissing = isPastOrToday && !entry && (!internshipStart || iso >= internshipStart);

      return {
        date: d,
        iso,
        dayName: format(d, 'EEE'),
        formattedShort: format(d, 'd MMM'),
        entry,
        isToday: iso === todayStr,
        isFuture: iso > todayStr,
        isMissing,
      };
    });
  }, [weekStart, todayStr, entriesByDate, internshipStart]);

  const currentWeekNumber = internshipStart
    ? getInternshipWeek(format(weekStart, 'yyyy-MM-dd'), internshipStart)
    : null;

  return (
    <Card className="p-5 sm:p-6 mb-6">
      {/* ─── Header & Controls ──────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <CalendarIcon className="h-4.5 w-4.5 text-blue-600" />
              Attendance & Log Status
            </h2>
            {streak > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
                <Flame className="h-3.5 w-3.5 text-amber-600 fill-amber-500" />
                {streak}-Day Streak!
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {viewMode === 'month'
              ? 'Select any date to view records or fill in unlogged days'
              : 'Workdays for the selected week (Monday through Friday)'}
          </p>
        </div>

        {/* View Toggle & Navigation Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Navigation controls */}
          <div className="flex items-center bg-slate-50 rounded-xl p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={handlePrev}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition shadow-2xs cursor-pointer"
              title={viewMode === 'month' ? 'Previous Month' : 'Previous Week'}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="px-2.5 text-xs font-bold text-slate-800 whitespace-nowrap min-w-[120px] text-center">
              {viewMode === 'month'
                ? format(currentDate, 'MMMM yyyy')
                : `Week ${currentWeekNumber || ''} · ${format(weekStart, 'd MMM')}`}
            </span>

            <button
              type="button"
              onClick={handleNext}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition shadow-2xs cursor-pointer"
              title={viewMode === 'month' ? 'Next Month' : 'Next Week'}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToday}
            className="text-xs font-semibold px-2.5 py-1.5"
          >
            Today
          </Button>

          {/* Mode Switcher: Month vs Week */}
          <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/70">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'month'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              <span>Month</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'week'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarRange className="h-3.5 w-3.5" />
              <span>Week</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Unlogged Workdays Alert & Quick-Fill Chips ──────────────────────── */}
      {viewMode === 'month' && missingWorkdaysInMonth.length > 0 && (
        <div className="mb-4 rounded-2xl bg-amber-50/80 border border-amber-200/90 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              <strong>{missingWorkdaysInMonth.length} unlogged {missingWorkdaysInMonth.length === 1 ? 'workday' : 'workdays'}</strong> in {format(currentDate, 'MMMM')}.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-amber-800 font-medium">Quick log:</span>
            {missingWorkdaysInMonth.slice(0, 4).map((d) => {
              const iso = format(d, 'yyyy-MM-dd');
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => onSelectDate(iso)}
                  className="px-2 py-0.5 rounded-lg bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100 hover:border-amber-400 transition cursor-pointer text-[11px] shadow-2xs"
                >
                  + {format(d, 'EEE, d MMM')}
                </button>
              );
            })}
            {missingWorkdaysInMonth.length > 4 && (
              <span className="text-[11px] text-amber-700">
                +{missingWorkdaysInMonth.length - 4} more below
              </span>
            )}
          </div>
        </div>
      )}

      {viewMode === 'month' && missingWorkdaysInMonth.length === 0 && (
        <div className="mb-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/90 px-3.5 py-2 flex items-center gap-2 text-xs text-emerald-900">
          <Check className="h-3.5 w-3.5 text-emerald-600 stroke-[3] shrink-0" />
          <span>
            All workdays up to date in <strong>{format(currentDate, 'MMMM yyyy')}</strong>!
          </span>
        </div>
      )}

      {/* ─── Month View Calendar Grid ────────────────────────────────────────── */}
      {viewMode === 'month' && (
        <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-2xs">
          {/* Day of week header row */}
          <div className="grid grid-cols-7 bg-slate-50/90 border-b border-slate-200 text-center py-2 text-xs font-bold text-slate-600">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => (
              <div key={day} className={idx >= 5 ? 'text-slate-400 font-medium' : ''}>
                {day}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {calendarDays.map((d) => {
              const iso = format(d, 'yyyy-MM-dd');
              const inCurrentMonth = isSameMonth(d, currentDate);
              const isWeekendDay = isWeekend(d);
              const isTodayDay = iso === todayStr;
              const isFutureDay = iso > todayStr;
              const entry = entriesByDate.get(iso);
              const isCompleted = entry?.status === 'completed';

              const isPastOrTodayWorkday = !isWeekendDay && !isFutureDay;
              const isMissingWorkday =
                isPastOrTodayWorkday && !entry && (!internshipStart || iso >= internshipStart);

              return (
                <div
                  key={iso}
                  onClick={() => {
                    if (entry) {
                      onSelectEntry(entry.id);
                    } else {
                      onSelectDate(iso);
                    }
                  }}
                  className={`min-h-[75px] sm:min-h-[88px] p-1.5 sm:p-2 transition-all flex flex-col justify-between cursor-pointer group relative ${
                    !inCurrentMonth
                      ? 'bg-slate-50/40 text-slate-300'
                      : isWeekendDay
                      ? 'bg-slate-50/30'
                      : 'bg-white'
                  } ${
                    isTodayDay
                      ? 'ring-2 ring-blue-500 ring-inset bg-blue-50/20'
                      : isMissingWorkday
                      ? 'hover:bg-amber-50/40'
                      : 'hover:bg-slate-50/80'
                  }`}
                >
                  {/* Date number and badges */}
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-bold rounded-md px-1.5 py-0.5 ${
                        isTodayDay
                          ? 'bg-blue-600 text-white'
                          : isMissingWorkday
                          ? 'text-amber-800 font-extrabold'
                          : inCurrentMonth
                          ? 'text-slate-700'
                          : 'text-slate-300'
                      }`}
                    >
                      {format(d, 'd')}
                    </span>

                    {/* Status Dot / Indicator */}
                    {entry && (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isCompleted ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        title={isCompleted ? 'Completed Entry' : 'Draft Entry'}
                      />
                    )}
                    {isMissingWorkday && (
                      <span
                        className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"
                        title="Unlogged Workday"
                      />
                    )}
                  </div>

                  {/* Day Content / Action */}
                  <div className="min-w-0">
                    {entry ? (
                      <div className="space-y-0.5">
                        <span
                          className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            isCompleted
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          ) : (
                            <Clock className="h-2.5 w-2.5" />
                          )}
                          <span>{isCompleted ? 'Done' : 'Draft'}</span>
                        </span>
                        <p className="text-[11px] font-medium text-slate-800 group-hover:text-blue-600 truncate transition-colors leading-tight">
                          {entry.title || '(Draft Entry)'}
                        </p>
                      </div>
                    ) : isMissingWorkday ? (
                      <div className="py-1">
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 sm:bg-amber-100/70 sm:px-1.5 sm:py-0.5 rounded border border-amber-200/80 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-colors">
                          <PlusCircle className="h-3 w-3 shrink-0" />
                          <span className="hidden sm:inline">Log Day</span>
                        </span>
                      </div>
                    ) : isWeekendDay ? (
                      <span className="text-[10px] text-slate-300 hidden sm:inline">Weekend</span>
                    ) : (
                      <span className="text-[10px] text-slate-300 hidden sm:inline">Upcoming</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Week View Cards (Enhanced with Full Workday Detail) ─────────────── */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {currentWeekDays.map((day) => {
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
                    : day.isMissing
                    ? 'border-amber-300 bg-amber-50/30'
                    : 'border-slate-200/80 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-xs font-bold ${
                      day.isToday
                        ? 'text-blue-700'
                        : day.isMissing
                        ? 'text-amber-800'
                        : 'text-slate-600'
                    }`}
                  >
                    {day.dayName}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {day.formattedShort}
                  </span>
                </div>

                <div className="mt-2">
                  {hasEntry ? (
                    <button
                      type="button"
                      onClick={() => onSelectEntry(day.entry!.id)}
                      className="w-full text-left group cursor-pointer"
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
                      type="button"
                      onClick={() => onSelectDate(day.iso)}
                      className={`w-full text-xs font-semibold rounded-xl py-1.5 px-2 flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        day.isMissing
                          ? 'bg-amber-100 text-amber-900 hover:bg-blue-600 hover:text-white border border-amber-300'
                          : 'text-blue-700 hover:text-blue-800 hover:bg-blue-50 border border-blue-200/80'
                      }`}
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>{day.isMissing ? 'Log Missing' : 'Log Day'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
