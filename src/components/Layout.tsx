import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  Settings,
  LogOut,
  GraduationCap,
  ChevronRight,
  Calendar,
  FileStack,
} from 'lucide-react';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import { useLogbook } from '../contexts/LogbookContext';
import { getInternshipWeek, todayISO } from '../utils/helpers';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Overview' },
  { to: '/logbook', icon: BookOpen, label: 'Logbook Archive' },
  { to: '/entries/new', icon: PlusCircle, label: 'New Entry' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[#fbfaf7]/95 backdrop-blur-md border-t border-[#e5e1d8] md:hidden z-40 pb-[max(env(safe-area-inset-bottom),0.35rem)] no-print">
      <div className="flex items-center justify-around px-2 py-1.5">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-lg text-xs transition-all duration-150 min-w-0 flex-1 min-h-[46px]
              ${isActive ? 'text-[#152232] bg-[#efece5] font-semibold' : 'text-stone-500 hover:text-[#152232] font-medium'}`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[#1e3a5f]" />
                )}
                <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-[#1e3a5f] stroke-[2.2]' : 'text-stone-400 stroke-[1.75]'}`} />
                <span className="truncate text-[11px] leading-tight">
                  {label === 'Logbook Archive' ? 'Logbook' : label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function Sidebar() {
  const { user, signOut } = useAuth();
  const { settings, entries } = useLogbook();
  const navigate = useNavigate();

  const today = todayISO();
  const currentWeek = getInternshipWeek(today, settings.internshipStart);
  const completedCount = entries.filter((e) => e.status === 'completed').length;

  let timelinePercent = 0;
  try {
    if (settings.internshipStart && settings.internshipEnd) {
      const start = parseISO(settings.internshipStart);
      const end = parseISO(settings.internshipEnd);
      const now = parseISO(today);
      const total = Math.max(1, differenceInCalendarDays(end, start));
      const elapsed = Math.min(total, Math.max(0, differenceInCalendarDays(now, start)));
      timelinePercent = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
    }
  } catch {
    timelinePercent = Math.min(100, completedCount * 4);
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const displayName = user?.email?.split('@')[0] || 'Student';
  const userInitials = displayName.slice(0, 2).toUpperCase();

  return (
    <aside className="hidden md:flex flex-col w-64 min-h-screen bg-[#152232] text-stone-200 border-r border-white/10 fixed left-0 top-0 bottom-0 z-40 no-print">
      {/* Brand Masthead */}
      <div className="px-5 pt-5 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#f6f4ef]">
            <GraduationCap className="h-4.5 w-4.5 stroke-[1.8]" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display font-semibold text-white text-lg leading-none tracking-tight">
              MyInternLog
            </h1>
            <p className="text-[11px] text-slate-400 font-medium truncate mt-1">
              {settings.organisation || 'Industrial Training'}
            </p>
          </div>
        </div>

        {/* Primary Action */}
        <button
          onClick={() => navigate('/entries/new')}
          className="mt-4 w-full flex items-center justify-center gap-2 h-9 px-3 rounded-lg bg-[#f6f4ef] text-[#152232] text-xs font-semibold hover:bg-white active:scale-[0.985] transition-all cursor-pointer shadow-xs"
        >
          <PlusCircle className="h-3.5 w-3.5 stroke-[2.2]" />
          <span>Record New Entry</span>
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500 font-mono">
          Workspace
        </p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `relative flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] transition-all duration-150 group
              ${isActive
                ? 'bg-white/12 text-white font-semibold'
                : 'text-slate-300/85 hover:bg-white/6 hover:text-white font-medium'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-4.5 rounded-r-full bg-[#e8c589]" />
                )}
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      isActive ? 'text-[#e8c589] stroke-[2.1]' : 'text-slate-400 group-hover:text-slate-200 stroke-[1.75]'
                    }`}
                  />
                  <span>{label}</span>
                </div>
              </>
            )}
          </NavLink>
        ))}

        {/* Quick Export Shortcut */}
        <div className="pt-4">
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500 font-mono">
            Submission
          </p>
          <button
            onClick={() => navigate('/logbook?compile=true')}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium text-slate-300/85 hover:bg-white/6 hover:text-white transition-colors cursor-pointer group"
          >
            <span className="flex items-center gap-2.5">
              <FileStack className="h-4 w-4 text-slate-400 group-hover:text-[#e8c589] transition-colors" />
              <span>Compile Word / PDF</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-slate-300" />
          </button>
        </div>

        {/* Placement Progress Tracker */}
        <div className="pt-5 px-1">
          <button
            type="button"
            onClick={() => navigate('/logbook')}
            className="w-full text-left p-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.09] border border-white/10 space-y-2 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-300">Placement Progress</span>
              <span className="font-semibold text-[#e8c589] text-[11px] font-mono">
                {currentWeek ? `Week ${currentWeek}` : 'Active'}
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#e8c589] rounded-full transition-all duration-500"
                style={{ width: `${Math.max(4, timelinePercent)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5 font-mono tabular-nums">
              <span>{completedCount} completed logs</span>
              <span>{timelinePercent}%</span>
            </div>
          </button>
        </div>
      </nav>

      {/* Account Footer */}
      <div className="p-3.5 border-t border-white/10">
        <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.04] border border-white/[0.06]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#243952] border border-white/10 text-[#f6f4ef] font-semibold text-xs flex items-center justify-center flex-shrink-0 font-mono">
              {userInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate leading-tight">
                {displayName}
              </p>
              <p className="text-[10px] text-slate-400 truncate leading-tight mt-0.5">
                {user?.email || 'Logged in'}
              </p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="p-1.5 text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 rounded-md transition-colors cursor-pointer"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}

export function TopHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useLogbook();

  const pageTitles: Record<string, string> = {
    '/': 'Placement Overview',
    '/logbook': 'Logbook Archive',
    '/entries/new': 'New Daily Entry',
    '/settings': 'Settings & Profile',
  };

  const title =
    pageTitles[location.pathname] ||
    (location.pathname.includes('/edit') ? 'Edit Daily Entry' : 'Logbook Record');

  return (
    <header className="sticky top-0 z-30 bg-[#f6f4ef]/88 backdrop-blur-md border-b border-[#e5e1d8] px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between no-print">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="md:hidden w-8 h-8 rounded-lg bg-[#152232] text-[#f6f4ef] flex items-center justify-center shrink-0">
          <GraduationCap className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[#152232] leading-tight truncate">{title}</h2>
          <p className="text-[11px] text-stone-500 hidden sm:block truncate">
            {settings.organisation ? `${settings.organisation}` : 'Industrial Training'}
            {settings.department ? ` · ${settings.department}` : ''}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium text-stone-600 bg-white border border-[#e3ded4] px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 font-mono tabular-nums shadow-[0_1px_2px_rgba(28,25,23,0.03)]">
          <Calendar className="h-3.5 w-3.5 text-[#1e3a5f]" />
          <span>{new Date().toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
        </span>
        {location.pathname !== '/entries/new' && (
          <button
            onClick={() => navigate('/entries/new')}
            className="md:hidden inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#152232] text-white text-xs font-semibold cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        )}
      </div>
    </header>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f6f4ef] text-stone-900">
      <Sidebar />
      <div className="md:ml-64 min-h-screen flex flex-col">
        <TopHeader />
        <main className="flex-1">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
