import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  Settings,
  LogOut,
  Sparkles,
  GraduationCap,
  ChevronRight,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLogbook } from '../contexts/LogbookContext';
import { isAiConfigured } from '../services/aiService';
import { getInternshipWeek, todayISO } from '../utils/helpers';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/logbook', icon: BookOpen, label: 'My Logbook' },
  { to: '/entries/new', icon: PlusCircle, label: 'New Entry' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/80 md:hidden z-40 safe-bottom">
      <div className="flex items-center justify-around px-2 py-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl text-xs font-semibold transition-all duration-150 min-w-0 flex-1
              ${isActive ? 'text-blue-600 bg-blue-50/70' : 'text-slate-500 hover:text-slate-800'}`
            }
          >
            {({ isActive }) => (
              <>
                <div className="relative">
                  <Icon className={`h-5 w-5 ${isActive ? 'text-blue-600 stroke-[2.25]' : 'stroke-[1.75]'}`} />
                  {to === '/entries/new' && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-blue-500 ring-2 ring-white" />
                  )}
                </div>
                <span className="truncate text-[11px] leading-tight">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function Sidebar() {
  const { user, signOut, isLocalMode } = useAuth();
  const { settings, entries } = useLogbook();
  const navigate = useNavigate();
  const aiReady = isAiConfigured(settings.geminiApiKey);

  const today = todayISO();
  const currentWeek = getInternshipWeek(today, settings.internshipStart);
  const completedCount = entries.filter((e) => e.status === 'completed').length;

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const userInitials = (user?.email || 'U')
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside className="hidden md:flex flex-col w-64 min-h-screen bg-white border-r border-slate-200/80 fixed left-0 top-0 bottom-0 z-40">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-600/20">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-extrabold text-slate-900 text-base leading-tight tracking-tight">
              MyInternLog
            </h1>
            <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1 mt-0.5">
              <span>Smart Logbook</span>
              <span className="text-slate-300">•</span>
              <span className="text-blue-600 font-semibold">AI Powered</span>
            </p>
          </div>
        </div>

        {/* Quick New Entry CTA in Sidebar */}
        <button
          onClick={() => navigate('/entries/new')}
          className="mt-4 w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-blue-600 text-white text-xs font-semibold shadow-sm shadow-blue-600/20 hover:bg-blue-700 active:scale-[0.98] transition-all"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Record New Entry</span>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Navigation
        </p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 group
              ${isActive
                ? 'bg-blue-50 text-blue-700 shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4.5 w-4.5 transition-colors ${
                      isActive ? 'text-blue-600 stroke-[2.25]' : 'text-slate-400 group-hover:text-slate-600 stroke-[1.75]'
                    }`}
                  />
                  <span>{label}</span>
                </div>
                {isActive && (
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                )}
              </>
            )}
          </NavLink>
        ))}

        {/* Sidebar Mini Tracker */}
        <div className="pt-5 px-1">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Internship Pace</span>
              <span className="font-bold text-blue-600 text-[11px]">
                {currentWeek ? `Week ${currentWeek}` : 'Active'}
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(10, completedCount * 5))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
              <span>{completedCount} entries completed</span>
              <ChevronRight className="h-3 w-3 text-slate-400" />
            </div>
          </div>
        </div>
      </nav>

      {/* Footer / User & System Status */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50 space-y-2">
        {/* Status Pills */}
        <div className="flex items-center justify-between px-1 text-[11px]">
          <div className="flex items-center gap-1.5 text-slate-600">
            <span className={`w-2 h-2 rounded-full ${aiReady ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span className="font-medium">{aiReady ? 'Gemini 3.5 Ready' : 'Key Needed'}</span>
          </div>
          {isLocalMode ? (
            <span className="text-[10px] bg-amber-100/80 text-amber-800 px-1.5 py-0.5 rounded font-semibold">
              Offline
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/60">
              <ShieldCheck className="h-3 w-3" />
              Cloud Sync
            </span>
          )}
        </div>

        {/* User Card */}
        <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
              {userInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 truncate leading-tight">
                {user?.email?.split('@')[0] || 'Student'}
              </p>
              <p className="text-[10px] text-slate-400 truncate leading-tight mt-0.5">
                {user?.email || 'Logged in'}
              </p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            title="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

export function TopHeader() {
  const location = useLocation();
  const { settings, refreshEntries } = useLogbook();
  const [syncing, setSyncing] = useState(false);
  const aiReady = isAiConfigured(settings.geminiApiKey);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await refreshEntries();
      toast.success('Synced latest logbook entries from cloud.');
    } catch {
      toast.error('Sync failed. Please check your connection.');
    } finally {
      setSyncing(false);
    }
  };

  // Derive friendly page name
  const pageTitles: Record<string, string> = {
    '/': 'Dashboard',
    '/logbook': 'Logbook Entries',
    '/entries/new': 'New Logbook Entry',
    '/settings': 'Internship Settings',
  };

  const title = pageTitles[location.pathname] || (location.pathname.includes('/edit') ? 'Edit Entry' : 'Logbook Record');

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/70 px-4 sm:px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="md:hidden w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
          ML
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 leading-tight">{title}</h2>
          <p className="text-[11px] text-slate-500 hidden sm:block">
            {settings.organisation ? `${settings.organisation} · ` : ''}{settings.department || 'Internship'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleSync}
          disabled={syncing}
          className={`p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors ${
            syncing ? 'animate-spin text-blue-600' : ''
          }`}
          title="Sync & refresh entries from Cloud"
        >
          <RefreshCw className="h-4 w-4" />
        </button>

        {aiReady ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
            <Sparkles className="h-3 w-3 text-blue-600" />
            <span className="hidden sm:inline">AI Assistant Active</span>
          </span>
        ) : (
          <NavLink
            to="/settings"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
          >
            <Sparkles className="h-3 w-3 text-amber-600" />
            <span>Connect Gemini</span>
          </NavLink>
        )}
      </div>
    </header>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar />
      <div className="md:ml-64 min-h-screen flex flex-col">
        <TopHeader />
        <main className="flex-1">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
