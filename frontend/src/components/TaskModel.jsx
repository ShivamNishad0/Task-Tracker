import React, { useCallback, useEffect, useState } from 'react';
import {
  PlusCircle,
  X,
  Save,
  AlignLeft,
  Flag,
  Calendar,
  CheckCircle2,
  Sparkles,
  Plus,
  Trash2,
  Tag,
  Columns,
} from 'lucide-react';
import { tasksAPI } from '../api/client';
import {
  CATEGORIES,
  getTaskStatus,
  isTaskCompleted,
} from '../utils/taskUtils';

const INITIAL_TASK = {
  title: '',
  description: '',
  priority: 'Medium',
  category: 'General',
  status: 'todo',
  subtasks: [],
  dueDate: '',
  completed: false,
  id: null,
};

const PRIORITIES = [
  {
    value: 'Low',
    active:
      'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  {
    value: 'Medium',
    active:
      'bg-amber-50 border-amber-500 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  {
    value: 'High',
    active:
      'bg-rose-50 border-rose-500 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  },
];

const STATUSES = [
  { id: 'todo', label: 'To Do' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'done', label: 'Done' },
];

const TaskModel = ({ isOpen, onClose, taskToEdit, onSave, onLogout }) => {
  const [taskData, setTaskData] = useState(INITIAL_TASK);
  const [newSubtask, setNewSubtask] = useState('');
  const [generatingAI, setGeneratingAI] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!isOpen) return;
    if (taskToEdit) {
      setTaskData({
        title: taskToEdit.title || '',
        description: taskToEdit.description || '',
        priority: taskToEdit.priority || 'Medium',
        category: taskToEdit.category || 'General',
        status: getTaskStatus(taskToEdit),
        subtasks: Array.isArray(taskToEdit.subtasks) ? taskToEdit.subtasks : [],
        dueDate: taskToEdit.dueDate?.split('T')[0] || '',
        completed: isTaskCompleted(taskToEdit),
        id: taskToEdit._id,
      });
    } else {
      setTaskData({ ...INITIAL_TASK, dueDate: today });
    }
    setNewSubtask('');
    setError(null);
  }, [isOpen, taskToEdit, today]);

  const handleGenerateSubtasks = async () => {
    if (!taskData.title.trim()) {
      setError('Enter a task title first so AI can break it down.');
      return;
    }
    setGeneratingAI(true);
    setError(null);
    try {
      const { data } = await tasksAPI.generateSubtasks(
        taskData.title,
        taskData.description
      );
      if (data.success && Array.isArray(data.subtasks)) {
        setTaskData((prev) => ({
          ...prev,
          subtasks: [...prev.subtasks, ...data.subtasks],
        }));
      }
    } catch (err) {
      console.error(err);
      setError('Could not generate AI subtasks right now.');
    } finally {
      setGeneratingAI(false);
    }
  };

  const addSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setTaskData((prev) => ({
      ...prev,
      subtasks: [...prev.subtasks, { title: trimmed, completed: false }],
    }));
    setNewSubtask('');
  };

  const toggleSubtask = (idx) => {
    setTaskData((prev) => ({
      ...prev,
      subtasks: prev.subtasks.map((st, i) =>
        i === idx ? { ...st, completed: !st.completed } : st
      ),
    }));
  };

  const removeSubtask = (idx) => {
    setTaskData((prev) => ({
      ...prev,
      subtasks: prev.subtasks.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (!taskData.title.trim()) {
        setError('Task title is required.');
        return;
      }
      if (taskData.dueDate && taskData.dueDate < today && !taskData.id) {
        setError('Due date cannot be in the past.');
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const isDone = taskData.completed || taskData.status === 'done';
        const payload = {
          title: taskData.title.trim(),
          description: taskData.description.trim(),
          priority: taskData.priority || 'Medium',
          category: taskData.category || 'General',
          status: isDone ? 'done' : taskData.status || 'todo',
          subtasks: taskData.subtasks,
          dueDate: taskData.dueDate || undefined,
          completed: isDone,
        };

        const { data } = taskData.id
          ? await tasksAPI.update(taskData.id, payload)
          : await tasksAPI.create(payload);

        onSave?.(data);
        onClose();
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401) {
          onLogout?.();
          return;
        }
        setError(
          err.response?.data?.message ||
            err.message ||
            'Failed to save task. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    },
    [taskData, today, onLogout, onSave, onClose]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-7 animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
              {taskData.id ? (
                <Save className="w-5 h-5" />
              ) : (
                <PlusCircle className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {taskData.id ? 'Edit Task' : 'Create New Task'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {taskData.id
                  ? 'Update details, subtasks, or status'
                  : 'Add a task or break it down with AI'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 p-3 rounded-xl border border-rose-200 dark:border-rose-800">
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Task Title *
            </label>
            <input
              type="text"
              value={taskData.title}
              onChange={(e) =>
                setTaskData((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g., Finalize quarterly roadmap"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              <AlignLeft className="w-3.5 h-3.5" />
              Description
            </label>
            <textarea
              rows={2}
              value={taskData.description}
              onChange={(e) =>
                setTaskData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Add notes, links, or acceptance criteria..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all resize-none"
            />
          </div>

          {/* Priority + Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Flag className="w-3.5 h-3.5" />
                Priority
              </label>
              <div className="grid grid-cols-3 gap-2">
                {PRIORITIES.map(({ value, active }) => {
                  const selected =
                    taskData.priority?.toLowerCase() === value.toLowerCase();
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        setTaskData((prev) => ({ ...prev, priority: value }))
                      }
                      className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${
                        selected
                          ? active
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Due Date
              </label>
              <input
                type="date"
                value={taskData.dueDate}
                min={taskData.id ? undefined : today}
                onChange={(e) =>
                  setTaskData((prev) => ({ ...prev, dueDate: e.target.value }))
                }
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
              />
            </div>
          </div>

          {/* Category + Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Tag className="w-3.5 h-3.5" />
                Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setTaskData((prev) => ({ ...prev, category: cat.id }))
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                      taskData.category === cat.id
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {cat.id}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Columns className="w-3.5 h-3.5" />
                Board Status
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {STATUSES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() =>
                      setTaskData((prev) => ({
                        ...prev,
                        status: st.id,
                        completed: st.id === 'done',
                      }))
                    }
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-all ${
                      taskData.status === st.id
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Subtasks + AI Breakdown */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Subtasks ({taskData.subtasks.length})
              </label>
              <button
                type="button"
                onClick={handleGenerateSubtasks}
                disabled={generatingAI}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs hover:opacity-95 disabled:opacity-60 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {generatingAI ? 'Generating...' : 'AI Subtasks'}
              </button>
            </div>

            <div className="flex gap-2 mb-2.5">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSubtask();
                  }
                }}
                placeholder="Add a subtask step..."
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500"
              />
              <button
                type="button"
                onClick={addSubtask}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-violet-100 dark:hover:bg-violet-900/40 transition-colors"
                aria-label="Add subtask"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {taskData.subtasks.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {taskData.subtasks.map((st, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70"
                  >
                    <label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!st.completed}
                        onChange={() => toggleSubtask(idx)}
                        className="h-3.5 w-3.5 accent-violet-600 rounded"
                      />
                      <span
                        className={`text-xs sm:text-sm truncate ${
                          st.completed
                            ? 'line-through text-slate-400'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {st.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => removeSubtask(idx)}
                      className="text-slate-400 hover:text-rose-500 p-1"
                      aria-label="Remove subtask"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 shadow-md shadow-violet-500/25 hover:opacity-95 transition-all disabled:opacity-60"
            >
              {loading
                ? 'Saving...'
                : taskData.id
                  ? 'Save Changes'
                  : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskModel;
