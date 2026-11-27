import { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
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
import { Card, Button, SegmentedControl } from './ui';
import type { LogbookEntry } from '../types';
import { getInternshipWeek, todayISO } from '../utils/helpers';

interface AttendanceCalendarProps {
  entries: LogbookEntry[];
  internshipStart?: string;
  internshipEnd?: string;
  streak?: number;
  onSelectDate: (dateIso: string) => void;
  onSelectEntry: (entryId: string) => void;
}

export function AttendanceCalendar({
  entries,
  internshipStart,
  onSelectDate,
  onSelectEntry,
}: AttendanceCalendarProps) {
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  const todayStr = todayISO();

  const entriesByDate = useMemo(() => {
    const map = new Map<string, LogbookEntry>();
    for (const e of entries) {
      map.set(e.date, e);
    }
    return map;
  }, [entries]);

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

  // Month View Computations
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = useMemo(
    () => eachDayOfInterval({ start: calStart, end: calEnd }),
    [calStart, calEnd],
  );

  // Missing workdays in the currently selected month
  const missingWorkdaysInMonth = useMemo(() => {
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    return daysInMonth.filter((d) => {
      const iso = format(d, 'yyyy-MM-dd');
      if (iso > todayStr) return false;
      if (isWeekend(d)) return false;
      if (internshipStart && iso < internshipStart) return false;
      return !entriesByDate.has(iso);
    });
  }, [monthStart, monthEnd, todayStr, internshipStart, entriesByDate]);

  // Week View Computations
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
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#efece5] mb-4">
        <div>
          <h2 className="text-xs font-mono font-bold text-[#152232] uppercase tracking-wider flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-[#1e3a5f]" />
            Attendance & Log Status
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            {viewMode === 'month'
              ? 'Select any date to open an existing entry or log a missing workday'
              : 'Workdays for the selected week (Monday through Friday)'}
          </p>
        </div>

        {/* View Toggle & Navigation Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#efece5] rounded-lg p-0.5 border border-[#e3ded4]">
            <button
              type="button"
              onClick={handlePrev}
              className="p-1.5 rounded-md text-stone-600 hover:text-[#152232] hover:bg-white transition cursor-pointer"
              title={viewMode === 'month' ? 'Previous Month' : 'Previous Week'}
              aria-label={viewMode === 'month' ? 'Previous Month' : 'Previous Week'}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <span className="px-2.5 text-xs font-semibold text-[#152232] whitespace-nowrap min-w-[126px] text-center font-mono">
              {viewMode === 'month'
                ? format(currentDate, 'MMMM yyyy')
                : `Week ${currentWeekNumber || ''} · ${format(weekStart, 'd MMM')}`}
            </span>

            <button
              type="button"
              onClick={handleNext}
              className="p-1.5 rounded-md text-stone-600 hover:text-[#152232] hover:bg-white transition cursor-pointer"
              title={viewMode === 'month' ? 'Next Month' : 'Next Week'}
              aria-label={viewMode === 'month' ? 'Next Month' : 'Next Week'}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToday}
            className="text-xs font-semibold"
          >
            Today
          </Button>

          <SegmentedControl<'month' | 'week'>
            size="sm"
            value={viewMode}
            onChange={(val) => setViewMode(val)}
            options={[
              { value: 'month', label: 'Month', icon: <CalendarDays className="h-3.5 w-3.5" /> },
              { value: 'week', label: 'Week', icon: <CalendarRange className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>
      </div>

      {/* Unlogged Workdays Strip */}
      {viewMode === 'month' && missingWorkdaysInMonth.length > 0 && (
        <div className="mb-4 rounded-xl bg-amber-50/80 border border-amber-200/80 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-950">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              <strong>
                {missingWorkdaysInMonth.length} unlogged{' '}
                {missingWorkdaysInMonth.length === 1 ? 'workday' : 'workdays'}
              </strong>{' '}
              in {format(currentDate, 'MMMM')}.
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
                  className="px-2 py-0.5 rounded-md bg-white border border-amber-300 font-semibold text-amber-950 hover:bg-amber-100 hover:border-amber-400 transition cursor-pointer text-[11px] font-mono"
                >
                  + {format(d, 'EEE, d MMM')}
                </button>
              );
            })}
            {missingWorkdaysInMonth.length > 4 && (
              <span className="text-[11px] text-amber-800 font-mono">
                +{missingWorkdaysInMonth.length - 4} more
              </span>
            )}
          </div>
        </div>
      )}

      {viewMode === 'month' && missingWorkdaysInMonth.length === 0 && (
        <div className="mb-4 rounded-xl bg-emerald-50/75 border border-emerald-200/80 px-3.5 py-2 flex items-center gap-2 text-xs text-emerald-900">
          <Check className="h-3.5 w-3.5 text-emerald-700 stroke-[3] shrink-0" />
          <span>
            All workdays up to date in <strong>{format(currentDate, 'MMMM yyyy')}</strong>.
          </span>
        </div>
      )}

      {/* Month View Grid */}
      {viewMode === 'month' && (
        <>
          <div className="border border-[#e7e4dc] rounded-xl overflow-hidden bg-white">
            <div className="grid grid-cols-7 bg-[#faf9f6] border-b border-[#e7e4dc] text-center py-2 text-[10px] font-semibold uppercase tracking-wider text-stone-500 font-mono">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => (
                <div key={day} className={idx >= 5 ? 'text-stone-400 font-medium' : ''}>
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-[#efece5]">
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
                    className={`min-h-[76px] sm:min-h-[90px] p-1.5 sm:p-2 transition-colors flex flex-col justify-between cursor-pointer group relative ${
                      !inCurrentMonth
                        ? 'bg-[#faf9f6]/60 text-stone-300'
                        : isWeekendDay
                        ? 'bg-[#faf9f6]/45'
                        : 'bg-white'
                    } ${
                      isTodayDay
                        ? 'ring-1 ring-[#1e3a5f] ring-inset bg-[#f2f5f9]/65'
                        : isMissingWorkday
                        ? 'hover:bg-amber-50/50'
                        : 'hover:bg-[#faf8f4]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-xs font-mono rounded-md px-1.5 py-0.5 tabular-nums ${
                          isTodayDay
                            ? 'bg-[#1e3a5f] text-white font-bold'
                            : isMissingWorkday
                            ? 'text-amber-900 font-bold bg-amber-100/70'
                            : inCurrentMonth
                            ? 'text-stone-700 font-medium'
                            : 'text-stone-300'
                        }`}
                      >
                        {format(d, 'd')}
                      </span>

                      {entry && (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isCompleted ? 'bg-emerald-600' : 'bg-amber-500'
                          }`}
                          title={isCompleted ? 'Completed Entry' : 'Draft Entry'}
                        />
                      )}
                      {isMissingWorkday && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-amber-500/80"
                          title="Unlogged Workday"
                        />
                      )}
                    </div>

                    <div className="min-w-0">
                      {entry ? (
                        <div className="space-y-0.5">
                          <span
                            className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                              isCompleted
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                                : 'bg-amber-50 text-amber-800 border border-amber-200/80'
                            }`}
                          >
                            {isCompleted ? (
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            ) : (
                              <Clock className="h-2.5 w-2.5" />
                            )}
                            <span>{isCompleted ? 'Done' : 'Draft'}</span>
                          </span>
                          <p className="text-[11px] font-medium text-stone-800 group-hover:text-[#1e3a5f] truncate transition-colors leading-tight">
                            {entry.title || '(Draft Entry)'}
                          </p>
                        </div>
                      ) : isMissingWorkday ? (
                        <div className="py-0.5">
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-800 sm:bg-amber-50 sm:px-1.5 sm:py-0.5 rounded border border-amber-200/80 group-hover:bg-[#152232] group-hover:text-white group-hover:border-[#152232] transition-colors">
                            <PlusCircle className="h-3 w-3 shrink-0" />
                            <span className="hidden sm:inline">Log Day</span>
                          </span>
                        </div>
                      ) : isWeekendDay ? (
                        <span className="text-[10px] text-stone-300 hidden sm:inline">Weekend</span>
                      ) : (
                        <span className="text-[10px] text-stone-300 hidden sm:inline">Upcoming</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subtle Legend Footer */}
          <div className="flex flex-wrap items-center gap-4 mt-3 px-1 text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Draft / Unlogged Workday
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#1e3a5f]" />
              Today
            </span>
          </div>
        </>
      )}

      {/* Week View Cards */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {currentWeekDays.map((day) => {
            const hasEntry = Boolean(day.entry);
            const isCompleted = day.entry?.status === 'completed';

            return (
              <div
                key={day.iso}
                className={`rounded-xl p-3.5 border transition-all flex flex-col justify-between min-h-[112px] ${
                  day.isToday
                    ? 'border-[#1e3a5f] bg-[#f2f5f9]/70 ring-1 ring-[#1e3a5f]'
                    : hasEntry
                    ? 'border-[#e7e4dc] bg-white hover:border-[#cfc9bc]'
                    : day.isMissing
                    ? 'border-amber-200 bg-amber-50/45'
                    : 'border-[#ece8df] bg-[#faf9f6]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-mono font-semibold ${
                      day.isToday
                        ? 'text-[#1e3a5f] font-bold'
                        : day.isMissing
                        ? 'text-amber-900'
                        : 'text-stone-600'
                    }`}
                  >
                    {day.dayName}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-stone-400">
                    {day.formattedShort}
                  </span>
                </div>

                <div className="mt-3">
                  {hasEntry ? (
                    <button
                      type="button"
                      onClick={() => onSelectEntry(day.entry!.id)}
                      className="w-full text-left group cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 mb-1.5">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            <Check className="h-2.5 w-2.5 text-emerald-600 stroke-[3]" />
                            Done
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            <Clock className="h-2.5 w-2.5 text-amber-600" />
                            Draft
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#152232] group-hover:text-[#1e3a5f] line-clamp-2 transition-colors leading-snug">
                        {day.entry?.title || '(Draft Entry)'}
                      </p>
                    </button>
                  ) : day.isFuture ? (
                    <span className="text-xs text-stone-400 italic block py-1">Upcoming</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectDate(day.iso)}
                      className={`w-full text-xs font-semibold rounded-lg py-2 px-2 flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        day.isMissing
                          ? 'bg-[#152232] text-white hover:bg-[#1e3a5f] btn-tactile'
                          : 'bg-[#efece5] text-stone-700 hover:bg-[#e5e0d5] border border-[#e2ddd3]'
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
