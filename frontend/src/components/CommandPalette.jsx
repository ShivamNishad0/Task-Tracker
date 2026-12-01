import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Home,
  ListChecks,
  CheckCircle2,
  UserCircle,
  Plus,
  Moon,
  Sun,
  CornerDownLeft,
  X,
  Wallet,
  PieChart,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { isTaskCompleted, getPriorityMeta } from '../utils/taskUtils';

const CommandPalette = ({ isOpen, onClose, tasks = [], onOpenNewTask }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { darkMode, toggleDarkMode } = useTheme();

  useEffect(() => {
    if (isOpen) setQuery('');
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const actions = useMemo(
    () => [
      {
        id: 'new-task',
        label: 'Create New Task',
        hint: 'Shortcut: N',
        icon: Plus,
        run: () => {
          onClose();
          onOpenNewTask?.();
        },
      },
      {
        id: 'toggle-theme',
        label: darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        hint: 'Theme',
        icon: darkMode ? Sun : Moon,
        run: () => {
          toggleDarkMode();
          onClose();
        },
      },
      {
        id: 'nav-dashboard',
        label: 'Go to Dashboard',
        hint: 'Page',
        icon: Home,
        run: () => {
          navigate('/');
          onClose();
        },
      },
      {
        id: 'nav-pending',
        label: 'Go to Pending Tasks',
        hint: 'Page',
        icon: ListChecks,
        run: () => {
          navigate('/pending');
          onClose();
        },
      },
      {
        id: 'nav-complete',
        label: 'Go to Completed Tasks',
        hint: 'Page',
        icon: CheckCircle2,
        run: () => {
          navigate('/complete');
          onClose();
        },
      },
      {
        id: 'nav-expenses',
        label: 'Go to Expenses',
        hint: 'Page',
        icon: Wallet,
        run: () => {
          navigate('/expenses');
          onClose();
        },
      },
      {
        id: 'nav-expense-charts',
        label: 'Go to Expense Analytics',
        hint: 'Page',
        icon: PieChart,
        run: () => {
          navigate('/expenses/charts');
          onClose();
        },
      },
      {
        id: 'nav-profile',
        label: 'Go to Profile & Security',
        hint: 'Page',
        icon: UserCircle,
        run: () => {
          navigate('/profile');
          onClose();
        },
      },
    ],
    [darkMode, toggleDarkMode, navigate, onClose, onOpenNewTask]
  );

  const q = query.trim().toLowerCase();

  const filteredActions = useMemo(
    () => actions.filter((a) => !q || a.label.toLowerCase().includes(q)),
    [actions, q]
  );

  const matchingTasks = useMemo(() => {
    if (!q) return tasks.slice(0, 4);
    return tasks
      .filter(
        (t) =>
          t.title?.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [tasks, q]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <Search className="w-5 h-5 text-violet-500 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search tasks..."
            className="flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {filteredActions.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Quick Actions
              </p>
              <div className="space-y-0.5">
                {filteredActions.map(({ id, label, hint, icon: Icon, run }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={run}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-violet-900/30 hover:text-violet-700 dark:hover:text-violet-300 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-violet-500" />
                      {label}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      {hint}
                      <CornerDownLeft className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingTasks.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Tasks
              </p>
              <div className="space-y-0.5">
                {matchingTasks.map((task) => {
                  const done = isTaskCompleted(task);
                  const p = getPriorityMeta(task.priority);
                  return (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() => {
                        navigate(done ? '/complete' : '/');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <span
                        className={`truncate ${
                          done ? 'line-through text-slate-400' : ''
                        }`}
                      >
                        {task.title}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ml-2 ${p.badge}`}
                      >
                        {p.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredActions.length === 0 && matchingTasks.length === 0 && (
            <p className="text-center text-sm text-slate-400 py-8">
              No matching commands or tasks.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
