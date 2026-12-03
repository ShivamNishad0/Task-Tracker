import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Home,
  Plus,
  Search,
  CheckCircle2,
  Layers,
  CalendarDays,
  LayoutList,
  Columns,
  Sparkles,
  Zap,
  Wallet,
  PiggyBank,
  ArrowRight,
} from 'lucide-react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import TaskItem from '../components/TaskItem';
import UnifiedCreateModal from '../components/UnifiedCreateModal';
import KanbanBoard from '../components/KanbanBoard';
import { tasksAPI, expensesAPI } from '../api/client';
import {
  detectQuickAddIntent,
  filterExpensesByMonth,
  getCurrentMonthKey,
  getPriorityMeta,
  isTaskCompleted,
  isTaskOverdue,
  sortTasks,
} from '../utils/taskUtils';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

const Dashboard = () => {
  const {
    tasks = [],
    expenses = [],
    budgets = {},
    refreshTasks = () => {},
    refreshExpenses = () => {},
    onLogout,
  } = useOutletContext() || {};
  const navigate = useNavigate();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createTab, setCreateTab] = useState('task');
  const [viewMode, setViewMode] = useState('list');
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickAddText, setQuickAddText] = useState('');
  const [addingQuick, setAddingQuick] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.metaKey ||
        e.ctrlKey
      ) {
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setCreateTab('task');
        setCreateModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentMonthKey = getCurrentMonthKey();

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(isTaskCompleted).length;
    const pending = total - completed;
    const monthExpenses = filterExpensesByMonth(expenses, currentMonthKey);
    const totalSpent = monthExpenses.reduce(
      (sum, e) => sum + Number(e.amount || 0),
      0
    );
    const budget = Number(budgets[currentMonthKey] || 0);
    const budgetLeft = budget > 0 ? budget - totalSpent : null;

    return {
      total,
      completed,
      pending,
      totalSpent,
      monthCount: monthExpenses.length,
      budgetLeft,
      budget,
    };
  }, [tasks, expenses, budgets, currentMonthKey]);

  const quickIntent = useMemo(
    () => detectQuickAddIntent(quickAddText),
    [quickAddText]
  );

  const focusTasks = useMemo(() => {
    return tasks
      .filter((t) => !isTaskCompleted(t))
      .sort((a, b) => {
        const aOverdue = isTaskOverdue(a.dueDate, false) ? 10 : 0;
        const bOverdue = isTaskOverdue(b.dueDate, false) ? 10 : 0;
        const weightDiff =
          getPriorityMeta(b.priority).weight +
          bOverdue -
          (getPriorityMeta(a.priority).weight + aOverdue);
        if (weightDiff !== 0) return weightDiff;
        const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
        const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
        return da - db;
      })
      .slice(0, 3);
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);

    const filtered = tasks.filter((task) => {
      if (query) {
        const titleMatch = task.title?.toLowerCase().includes(query);
        const descMatch = task.description?.toLowerCase().includes(query);
        const catMatch = task.category?.toLowerCase().includes(query);
        if (!titleMatch && !descMatch && !catMatch) return false;
      }

      const dueDate = task.dueDate ? new Date(task.dueDate) : null;
      switch (filter) {
        case 'today':
          return dueDate && dueDate.toDateString() === today.toDateString();
        case 'week':
          return dueDate && dueDate >= today && dueDate <= nextWeek;
        case 'high':
        case 'medium':
        case 'low':
          return task.priority?.toLowerCase() === filter;
        default:
          return true;
      }
    });

    return sortTasks(filtered, 'newest');
  }, [tasks, filter, searchQuery]);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!quickAddText.trim() || addingQuick || !quickIntent.payload) return;
    setAddingQuick(true);
    try {
      if (quickIntent.type === 'expense') {
        await expensesAPI.create(quickIntent.payload);
        refreshExpenses();
      } else {
        await tasksAPI.create(quickIntent.payload);
        refreshTasks();
      }
      setQuickAddText('');
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) onLogout?.();
    } finally {
      setAddingQuick(false);
    }
  };

  const recentExpenses = useMemo(() => expenses.slice(0, 3), [expenses]);

  const statCards = [
    {
      label: 'Total Tasks',
      value: stats.total,
      sub: `${stats.pending} pending`,
      icon: Layers,
      iconBg:
        'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    },
    {
      label: 'Completed',
      value: stats.completed,
      sub: stats.total
        ? `${Math.round((stats.completed / stats.total) * 100)}% done`
        : '0% done',
      icon: CheckCircle2,
      iconBg:
        'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Spent (This Month)',
      value: `$${stats.totalSpent.toFixed(2)}`,
      sub: `${stats.monthCount} expenses from 1st`,
      icon: Wallet,
      iconBg:
        'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    },
    {
      label: 'Budget Left',
      value:
        stats.budgetLeft !== null
          ? `$${stats.budgetLeft.toFixed(2)}`
          : 'Not set',
      sub: stats.budget > 0 ? `of $${stats.budget.toFixed(0)}` : 'Set in Expenses',
      icon: PiggyBank,
      iconBg:
        'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Hero Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 shrink-0">
              <Home className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
              Unified Overview
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your tasks &amp; expenses in one place · Press{' '}
            <kbd className="px-1.5 py-0.5 text-[11px] bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
              N
            </kbd>{' '}
            to create
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200/70 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'board'
                  ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Board
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreateTab('task');
              setCreateModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-sm font-semibold shadow-md shadow-violet-500/25 hover:opacity-95 active:scale-[0.99] transition-all"
          >
            <Plus className="w-4 h-4" />
            Create
          </button>
        </div>
      </div>

      {/* Smart Dual-Intent Quick-Add */}
      <form
        onSubmit={handleQuickAdd}
        className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2 pl-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs focus-within:ring-2 focus-within:ring-violet-500/20 focus-within:border-violet-500 transition-all"
      >
        <Zap className="w-4 h-4 text-violet-500 shrink-0" />
        <input
          type="text"
          value={quickAddText}
          onChange={(e) => setQuickAddText(e.target.value)}
          placeholder='Quick add Task ("Submit report tomorrow high") or Expense ("$25 lunch #food")'
          className="flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none min-w-0"
        />
        {quickAddText.trim() && (
          <span
            className={`hidden sm:inline-flex text-[11px] font-bold px-2.5 py-1 rounded-lg ${
              quickIntent.type === 'expense'
                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                : 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
            }`}
          >
            {quickIntent.type === 'expense' ? 'Expense' : 'Task'}
          </span>
        )}
        <button
          type="submit"
          disabled={addingQuick || !quickAddText.trim()}
          className="px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-40 transition-colors shrink-0"
        >
          {addingQuick ? 'Adding...' : 'Quick Add'}
        </button>
      </form>

      {/* Combined KPI Cards (Tasks + Expenses) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map(({ label, value, sub, icon: Icon, iconBg }) => (
          <div
            key={label}
            className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {label}
              </span>
              <div className={`p-1.5 rounded-lg ${iconBg}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
              {value}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">{sub}</p>
          </div>
        ))}
      </div>

      {/* Recent Expenses Snapshot + Today's Focus */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Today's Focus */}
        <div className="bg-gradient-to-br from-violet-600/10 via-purple-600/5 to-fuchsia-600/10 dark:from-violet-950/60 dark:to-fuchsia-950/40 rounded-2xl p-4 border border-violet-200/70 dark:border-violet-800/60">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Today&apos;s Focus
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setCreateTab('task');
                setCreateModalOpen(true);
              }}
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
            >
              + Task
            </button>
          </div>

          {focusTasks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              No pending tasks — you&apos;re all caught up!
            </p>
          ) : (
            <div className="space-y-2">
              {focusTasks.map((task) => {
                const p = getPriorityMeta(task.priority);
                return (
                  <div
                    key={task._id}
                    className="bg-white/90 dark:bg-slate-900/90 rounded-xl px-3 py-2.5 border border-violet-100 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {task.title}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${p.badge}`}
                    >
                      {p.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Expenses */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-rose-500" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Recent Expenses
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCreateTab('expense');
                  setCreateModalOpen(true);
                }}
                className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
              >
                + Expense
              </button>
              <button
                type="button"
                onClick={() => navigate('/expenses')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-violet-600"
              >
                View all
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {recentExpenses.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              No expenses yet. Try typing &quot;$15 coffee #food&quot; above!
            </p>
          ) : (
            <div className="space-y-2">
              {recentExpenses.map((exp) => (
                <div
                  key={exp._id}
                  className="bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3 py-2.5 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {exp.note || exp.category}
                    </p>
                    <p className="text-[10px] text-slate-400">{exp.category}</p>
                  </div>
                  <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400 shrink-0">
                    -${Number(exp.amount).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks by title, description, or #category... (/)"
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  filter === opt.id
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task List or Kanban Board */}
      {viewMode === 'board' ? (
        <KanbanBoard
          tasks={filteredTasks}
          onRefresh={refreshTasks}
          onLogout={onLogout}
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto mb-3">
                <CalendarDays className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white">
                {searchQuery || filter !== 'all'
                  ? 'No matching tasks found'
                  : 'Your task list is empty'}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5 max-w-sm mx-auto">
                {searchQuery || filter !== 'all'
                  ? 'Try clearing your search or switching the active filter.'
                  : 'Use Quick Add above or click Create to add a Task or Expense.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCreateTab('task');
                  setCreateModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Task / Expense
              </button>
            </div>
          ) : (
            filteredTasks.map((task) => (
              <TaskItem
                key={task._id}
                task={task}
                onRefresh={refreshTasks}
                onLogout={onLogout}
              />
            ))
          )}
        </div>
      )}

      <UnifiedCreateModal
        isOpen={createModalOpen}
        initialTab={createTab}
        onClose={() => setCreateModalOpen(false)}
        onSaved={(type) => {
          if (type === 'expense') refreshExpenses();
          else refreshTasks();
        }}
        onLogout={onLogout}
      />
    </div>
  );
};

export default Dashboard;
