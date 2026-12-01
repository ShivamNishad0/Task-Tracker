import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  ListChecks,
  CheckCircle2,
  UserCircle,
  Sparkles,
  Lightbulb,
  X,
  Wallet,
  PieChart,
} from 'lucide-react';
import { isTaskCompleted } from '../utils/taskUtils';

const NAV_ITEMS = [
  { text: 'Dashboard', path: '/', icon: Home },
  { text: 'Pending Tasks', path: '/pending', icon: ListChecks },
  { text: 'Completed Tasks', path: '/complete', icon: CheckCircle2 },
  { text: 'Expenses', path: '/expenses', icon: Wallet },
  { text: 'Expense Charts', path: '/expenses/charts', icon: PieChart },
  { text: 'Profile', path: '/profile', icon: UserCircle },
];

const Sidebar = ({ user, tasks = [], mobileOpen, setMobileOpen }) => {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(isTaskCompleted).length;
  const productivity = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  const username = user?.name || 'User';
  const initial = username.charAt(0).toUpperCase();

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const renderLinks = (isMobile = false) => (
    <nav className="space-y-1.5" aria-label="Main navigation">
      {NAV_ITEMS.map(({ text, path, icon: Icon }) => (
        <NavLink
          key={path}
          to={path}
          end={path === '/'}
          onClick={() => isMobile && setMobileOpen(false)}
          className={({ isActive }) =>
            [
              'group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
              isMobile ? 'justify-start' : 'md:justify-center lg:justify-start',
              isActive
                ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/25'
                : 'text-slate-600 dark:text-slate-300 hover:bg-violet-50 dark:hover:bg-slate-800 hover:text-violet-700 dark:hover:text-violet-400',
            ].join(' ')
          }
          title={!isMobile ? text : undefined}
        >
          {({ isActive }) => (
            <>
              <Icon
                className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-400 group-hover:text-violet-600 dark:group-hover:text-violet-400'
                }`}
              />
              <span className={isMobile ? 'block' : 'hidden lg:block truncate'}>
                {text}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop & Tablet Sidebar */}
      <aside className="hidden md:flex flex-col fixed top-16 left-0 bottom-0 w-20 lg:w-64 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800 z-20 transition-all duration-300">
        {/* User Greeting (lg+) */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 hidden lg:block">
          <div className="flex items-center gap-3 p-2 rounded-2xl bg-slate-50/80 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/70">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 flex items-center justify-center text-white font-bold shadow-sm shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                Hey, {username}
              </h2>
              <p className="text-xs text-violet-600 dark:text-violet-400 font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span className="truncate">Stay focused today</span>
              </p>
            </div>
          </div>
        </div>

        {/* Navigation + Productivity */}
        <div className="flex-1 overflow-y-auto p-3 lg:p-4 flex flex-col gap-5">
          {/* Productivity Card (lg+) */}
          <div className="hidden lg:block bg-gradient-to-br from-violet-50 to-fuchsia-50/70 dark:from-violet-950/50 dark:to-fuchsia-950/30 rounded-2xl p-3.5 border border-violet-100/80 dark:border-violet-800/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Productivity
              </span>
              <span className="text-xs font-bold bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-full shadow-xs border border-violet-100 dark:border-violet-800">
                {productivity}%
              </span>
            </div>
            <div className="w-full h-2 bg-violet-200/60 dark:bg-violet-900/50 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-600 to-fuchsia-500 rounded-full transition-all duration-500"
                style={{ width: `${productivity}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
              {completedTasks} of {totalTasks} tasks completed
            </p>
          </div>

          {renderLinks(false)}

          {/* Pro Tip Card */}
          <div className="mt-auto hidden lg:block">
            <div className="bg-slate-900 dark:bg-slate-800 text-white rounded-2xl p-4 relative overflow-hidden">
              <div className="absolute -right-4 -top-4 w-20 h-20 rounded-full bg-violet-500/20 blur-xl" />
              <div className="flex items-start gap-2.5 relative">
                <div className="p-2 bg-white/10 rounded-xl shrink-0">
                  <Lightbulb className="w-4 h-4 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">Pro Shortcuts</h3>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    Use <strong>Ctrl+K</strong> for quick commands, <strong>N</strong> for a new task, or <strong>/</strong> to search.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs animate-fadeIn"
            onClick={() => setMobileOpen(false)}
          />
          <div
            className="fixed top-0 left-0 bottom-0 w-72 max-w-[85vw] bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 h-16 border-b border-slate-100 dark:border-slate-800">
              <span className="text-lg font-extrabold bg-gradient-to-r from-violet-700 to-fuchsia-600 dark:from-violet-400 dark:to-fuchsia-400 bg-clip-text text-transparent">
                Task Tracker
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 flex items-center justify-center text-white font-bold shadow-sm">
                  {initial}
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                    Hey, {username}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {user?.email}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <div className="bg-violet-50 dark:bg-violet-950/50 rounded-2xl p-3.5 border border-violet-100 dark:border-violet-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
                    PRODUCTIVITY
                  </span>
                  <span className="text-xs font-bold bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-full">
                    {productivity}%
                  </span>
                </div>
                <div className="w-full h-2 bg-violet-200/60 dark:bg-violet-900/50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-600 to-fuchsia-500 rounded-full"
                    style={{ width: `${productivity}%` }}
                  />
                </div>
              </div>

              {renderLinks(true)}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
