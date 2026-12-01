import React, { useMemo, useState } from 'react';
import { Clock, Plus, ListChecks, ArrowUpDown } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import TaskItem from '../components/TaskItem';
import TaskModel from '../components/TaskModel';
import { isTaskCompleted, sortTasks } from '../utils/taskUtils';

const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest' },
  { id: 'oldest', label: 'Oldest' },
  { id: 'priority', label: 'Priority' },
  { id: 'dueDate', label: 'Due Date' },
];

const PendingPage = () => {
  const { tasks = [], refreshTasks = () => {}, onLogout } =
    useOutletContext() || {};
  const [sortBy, setSortBy] = useState('newest');
  const [showModal, setShowModal] = useState(false);

  const pendingTasks = useMemo(() => {
    const filtered = tasks.filter((t) => !isTaskCompleted(t));
    return sortTasks(filtered, sortBy);
  }, [tasks, sortBy]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <ListChecks className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Pending Tasks
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {pendingTasks.length} task{pendingTasks.length !== 1 ? 's' : ''}{' '}
            awaiting completion
          </p>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <ArrowUpDown className="w-3.5 h-3.5" />
            Sort:
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto">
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

      {/* Quick Add Card */}
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="w-full group flex items-center justify-center gap-2.5 p-4 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-violet-400 bg-white/60 dark:bg-slate-900/60 hover:bg-violet-50/40 dark:hover:bg-violet-950/30 text-slate-500 dark:text-slate-400 hover:text-violet-700 dark:hover:text-violet-300 transition-all"
      >
        <div className="w-8 h-8 rounded-xl bg-violet-50 group-hover:bg-violet-600 text-violet-600 group-hover:text-white flex items-center justify-center transition-colors">
          <Plus className="w-4 h-4" />
        </div>
        <span className="text-sm font-semibold">Add a new pending task</span>
      </button>

      {/* Task List */}
      <div className="space-y-3">
        {pendingTasks.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
              <Clock className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              All caught up!
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
              You have no pending tasks right now. Great work!
            </p>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create New Task
            </button>
          </div>
        ) : (
          pendingTasks.map((task) => (
            <TaskItem
              key={task._id}
              task={task}
              onRefresh={refreshTasks}
              onLogout={onLogout}
            />
          ))
        )}
      </div>

      <TaskModel
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSave={() => refreshTasks()}
        onLogout={onLogout}
      />
    </div>
  );
};

export default PendingPage;
