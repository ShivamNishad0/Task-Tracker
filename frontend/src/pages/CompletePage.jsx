import React, { useState, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, ArrowUpDown } from 'lucide-react';
import TaskItem from '../components/TaskItem';
import { isTaskCompleted, sortTasks } from '../utils/taskUtils';

const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest' },
  { id: 'oldest', label: 'Oldest' },
  { id: 'priority', label: 'Priority' },
];

const CompletePage = () => {
  const { tasks = [], refreshTasks = () => {}, onLogout } =
    useOutletContext() || {};
  const [sortBy, setSortBy] = useState('newest');

  const completedTasks = useMemo(() => {
    const filtered = tasks.filter(isTaskCompleted);
    return sortTasks(filtered, sortBy);
  }, [tasks, sortBy]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Completed Tasks
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {completedTasks.length} task
            {completedTasks.length !== 1 ? 's' : ''} marked as complete
          </p>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <ArrowUpDown className="w-3.5 h-3.5" />
            Sort:
          </span>
          <div className="flex items-center gap-1.5">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  sortBy === opt.id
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

      {/* Task List */}
      <div className="space-y-3">
        {completedTasks.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              No completed tasks yet
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Complete some tasks and they will appear here.
            </p>
          </div>
        ) : (
          completedTasks.map((task) => (
            <TaskItem
              key={task._id}
              task={task}
              onRefresh={refreshTasks}
              onLogout={onLogout}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default CompletePage;
