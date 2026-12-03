import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import {
  TrendingUp,
  CheckCircle2,
  Clock,
  Flame,
  RefreshCw,
  BarChart3,
} from 'lucide-react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import Chatbot from './Chatbot';
import CommandPalette from './CommandPalette';
import UnifiedCreateModal from './UnifiedCreateModal';
import { tasksAPI, expensesAPI, authAPI } from '../api/client';
import {
  filterExpensesByMonth,
  getCurrentMonthKey,
  getWeeklyStats,
  isTaskCompleted,
  isTaskOverdue,
} from '../utils/taskUtils';

const Layout = ({ user = {}, onLogout }) => {
  const [tasks, setTasks] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState(() => {
    try {
      const saved = localStorage.getItem('monthlyBudgets');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);

  const fetchExpenses = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const { data } = await expensesAPI.getAll();
      setExpenses(Array.isArray(data?.expenses) ? data.expenses : []);
    } catch (err) {
      console.error('Error loading expenses:', err);
    }
  }, []);

  const fetchBudgets = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const { data } = await authAPI.getBudgets();
      if (data?.success && data.budgets) {
        setBudgets(data.budgets);
        localStorage.setItem('monthlyBudgets', JSON.stringify(data.budgets));
      }
    } catch (err) {
      console.error('Error loading budgets:', err);
    }
  }, []);

  const saveMonthlyBudget = useCallback(async (month, amount) => {
    const num = Number(amount) || 0;
    setBudgets((prev) => {
      const next = { ...prev, [month]: num };
      localStorage.setItem('monthlyBudgets', JSON.stringify(next));
      return next;
    });
    try {
      const { data } = await authAPI.setBudget(month, num);
      if (data?.success && data.budgets) {
        setBudgets(data.budgets);
        localStorage.setItem('monthlyBudgets', JSON.stringify(data.budgets));
      }
    } catch (err) {
      console.error('Error saving budget:', err);
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setError(null);
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('No auth token found');

      const { data } = await tasksAPI.getAll();
      const arr = Array.isArray(data)
        ? data
        : Array.isArray(data?.tasks)
          ? data.tasks
          : Array.isArray(data?.data)
            ? data.data
            : [];

      setTasks(arr);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || err.message || 'Unable to load tasks'
      );
      if (err.response?.status === 401 && onLogout) {
        onLogout();
      }
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    fetchTasks();
    fetchExpenses();
    fetchBudgets();
  }, [fetchTasks, fetchExpenses, fetchBudgets]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const stats = useMemo(() => {
    const completedTasks = tasks.filter(isTaskCompleted).length;
    const totalCount = tasks.length;
    const pendingCount = totalCount - completedTasks;
    const overdueCount = tasks.filter((t) =>
      isTaskOverdue(t.dueDate, isTaskCompleted(t))
    ).length;
    const highPriorityPending = tasks.filter(
      (t) => !isTaskCompleted(t) && t.priority?.toLowerCase() === 'high'
    ).length;
    const completionPercentage = totalCount
      ? Math.round((completedTasks / totalCount) * 100)
      : 0;

    return {
      totalCount,
      completedTasks,
      pendingCount,
      overdueCount,
      highPriorityPending,
      completionPercentage,
    };
  }, [tasks]);

  const weeklyStats = useMemo(() => getWeeklyStats(tasks), [tasks]);
  const maxDayTotal = Math.max(1, ...weeklyStats.map((d) => d.total));

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 md:pl-24 lg:pl-72 pt-24">
        <div className="max-w-5xl mx-auto space-y-4 animate-pulse">
          <div className="h-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800"
              />
            ))}
          </div>
          <div className="h-32 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
          <div className="h-32 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 flex items-center justify-center">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-rose-200 dark:border-rose-800 shadow-lg max-w-md w-full text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <Flame className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-1">
            Error Loading Tasks
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            {error}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchTasks();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-violet-600 text-white rounded-xl text-sm font-semibold hover:bg-violet-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors">
      <Navbar
        user={user}
        onLogout={onLogout}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onOpenCommandPalette={() => setPaletteOpen(true)}
      />

      <Sidebar
        user={user}
        tasks={tasks}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      <main className="flex-1 md:pl-20 lg:pl-64 transition-all duration-300 overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Primary Route Content */}
            <div className="xl:col-span-8 min-w-0">
              <Outlet
                context={{
                  tasks,
                  expenses,
                  budgets,
                  saveMonthlyBudget,
                  refreshTasks: fetchTasks,
                  refreshExpenses: fetchExpenses,
                  onLogout,
                  onOpenNewTaskModal: () => setNewTaskOpen(true),
                }}
              />
            </div>

            {/* Right Analytics Rail */}
            <aside className="xl:col-span-4 space-y-5 xl:sticky xl:top-22">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                    Workspace Pulse
                  </h3>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
                    {stats.completionPercentage}% Done
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mb-5">
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    <span>Overall Progress</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {stats.completedTasks}/{stats.totalCount}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-500 rounded-full transition-all duration-500"
                      style={{ width: `${stats.completionPercentage}%` }}
                    />
                  </div>
                </div>

                {/* Mini Stat Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-emerald-600 mb-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Completed
                      </span>
                    </div>
                    <p className="text-xl font-bold text-slate-800 dark:text-white">
                      {stats.completedTasks}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-amber-600 mb-1">
                      <Clock className="w-4 h-4" />
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Pending
                      </span>
                    </div>
                    <p className="text-xl font-bold text-slate-800 dark:text-white">
                      {stats.pendingCount}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50">
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 mb-1">
                      <Flame className="w-4 h-4" />
                      <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                        High Priority
                      </span>
                    </div>
                    <p className="text-xl font-bold text-rose-700 dark:text-rose-300">
                      {stats.highPriorityPending}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/50">
                    <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400 mb-1">
                      <Clock className="w-4 h-4" />
                      <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                        This Month
                      </span>
                    </div>
                    <p className="text-xl font-bold text-violet-700 dark:text-violet-300 truncate">
                      ${filterExpensesByMonth(expenses, getCurrentMonthKey())
                        .reduce((s, e) => s + Number(e.amount || 0), 0)
                        .toFixed(0)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Weekly Productivity Bar Chart */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                    7-Day Activity
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Completed / Total
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                  {weeklyStats.map((day, idx) => {
                    const totalH = Math.round((day.total / maxDayTotal) * 100);
                    const doneH = day.total
                      ? Math.round((day.completed / maxDayTotal) * 100)
                      : 0;
                    return (
                      <div
                        key={idx}
                        className="flex flex-col items-center gap-1.5 h-full justify-end"
                        title={`${day.label}: ${day.completed}/${day.total} completed`}
                      >
                        <div className="w-full max-w-[20px] h-20 bg-slate-100 dark:bg-slate-800 rounded-lg relative overflow-hidden flex items-end">
                          <div
                            className="w-full bg-violet-200 dark:bg-violet-900/60 rounded-t-md transition-all duration-500"
                            style={{ height: `${totalH}%` }}
                          />
                          <div
                            className="w-full bg-gradient-to-t from-violet-600 to-fuchsia-500 rounded-t-md absolute bottom-0 left-0 transition-all duration-500"
                            style={{ height: `${doneH}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        tasks={tasks}
        onOpenNewTask={() => setNewTaskOpen(true)}
      />

      <UnifiedCreateModal
        isOpen={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        onSaved={(type) => {
          if (type === 'expense') fetchExpenses();
          else fetchTasks();
        }}
        onLogout={onLogout}
      />

      <Chatbot />
    </div>
  );
};

export default Layout;
