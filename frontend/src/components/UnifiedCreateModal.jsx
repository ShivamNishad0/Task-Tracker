import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Wallet,
  X,
  PlusCircle,
  Sparkles,
  Plus,
  Trash2,
  Flag,
  Calendar,
  Tag,
  AlignLeft,
  DollarSign,
  FileText,
} from 'lucide-react';
import { tasksAPI, expensesAPI } from '../api/client';
import { CATEGORIES } from '../utils/taskUtils';

const EXPENSE_CATEGORIES = ['Food', 'Travel', 'Bills', 'Entertainment', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High'];

const UnifiedCreateModal = ({
  isOpen,
  initialTab = 'task',
  onClose,
  onSaved,
  onLogout,
}) => {
  const today = new Date().toISOString().split('T')[0];
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Task state
  const [taskData, setTaskData] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    category: 'General',
    dueDate: today,
    subtasks: [],
  });
  const [newSubtask, setNewSubtask] = useState('');
  const [generatingAI, setGeneratingAI] = useState(false);

  // Expense state
  const [expenseData, setExpenseData] = useState({
    amount: '',
    category: 'Food',
    date: today,
    note: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setError(null);
    setTaskData({
      title: '',
      description: '',
      priority: 'Medium',
      category: 'General',
      dueDate: today,
      subtasks: [],
    });
    setExpenseData({
      amount: '',
      category: 'Food',
      date: today,
      note: '',
    });
    setNewSubtask('');
  }, [isOpen, initialTab, today]);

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
        setTaskData((p) => ({
          ...p,
          subtasks: [...p.subtasks, ...data.subtasks],
        }));
      }
    } catch {
      setError('Could not generate AI subtasks right now.');
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    if (!taskData.title.trim()) {
      setError('Task title is required.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await tasksAPI.create({
        ...taskData,
        title: taskData.title.trim(),
        description: taskData.description.trim(),
        status: 'todo',
        completed: false,
      });
      onSaved?.('task');
      onClose();
    } catch (err) {
      if (err.response?.status === 401) return onLogout?.();
      setError(err.response?.data?.message || 'Failed to create task.');
    } finally {
      setLoading(false);
    }
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    const amt = parseFloat(expenseData.amount);
    if (!amt || amt <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await expensesAPI.create({
        amount: amt,
        category: expenseData.category,
        date: expenseData.date || today,
        note: expenseData.note.trim(),
      });
      onSaved?.('expense');
      onClose();
    } catch (err) {
      if (err.response?.status === 401) return onLogout?.();
      setError(err.response?.data?.message || 'Failed to add expense.');
    } finally {
      setLoading(false);
    }
  };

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
        {/* Header + Mode Switcher */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Quick Create
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose what you want to add
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs: Task | Expense */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('task');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'task'
                ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            New Task
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('expense');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'expense'
                ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Wallet className="w-4 h-4" />
            New Expense
          </button>
        </div>

        {error && (
          <div className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 p-3 rounded-xl border border-rose-200 dark:border-rose-800 mb-4">
            {error}
          </div>
        )}

        {activeTab === 'task' ? (
          <form onSubmit={handleTaskSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Task Title *
              </label>
              <input
                type="text"
                value={taskData.title}
                onChange={(e) =>
                  setTaskData((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="e.g., Prepare sprint demo"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500"
                required
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <AlignLeft className="w-3.5 h-3.5" />
                Description
              </label>
              <textarea
                rows={2}
                value={taskData.description}
                onChange={(e) =>
                  setTaskData((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Optional notes..."
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  <Flag className="w-3.5 h-3.5" />
                  Priority
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {PRIORITIES.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        setTaskData((prev) => ({ ...prev, priority: p }))
                      }
                      className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                        taskData.priority === p
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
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
                  min={today}
                  onChange={(e) =>
                    setTaskData((p) => ({ ...p, dueDate: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Tag className="w-3.5 h-3.5" />
                Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setTaskData((p) => ({ ...p, category: c.id }))
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      taskData.category === c.id
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {c.id}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Subtasks */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Subtasks ({taskData.subtasks.length})
                </span>
                <button
                  type="button"
                  onClick={handleGenerateSubtasks}
                  disabled={generatingAI}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white"
                >
                  <Sparkles className="w-3 h-3" />
                  {generatingAI ? 'Generating...' : 'AI Subtasks'}
                </button>
              </div>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (!newSubtask.trim()) return;
                      setTaskData((p) => ({
                        ...p,
                        subtasks: [
                          ...p.subtasks,
                          { title: newSubtask.trim(), completed: false },
                        ],
                      }));
                      setNewSubtask('');
                    }
                  }}
                  placeholder="Add step..."
                  className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSubtask.trim()) return;
                    setTaskData((p) => ({
                      ...p,
                      subtasks: [
                        ...p.subtasks,
                        { title: newSubtask.trim(), completed: false },
                      ],
                    }));
                    setNewSubtask('');
                  }}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {taskData.subtasks.map((st, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs px-3 py-1.5 mb-1 rounded-lg bg-slate-50 dark:bg-slate-800"
                >
                  <span className="truncate text-slate-700 dark:text-slate-200">
                    {st.title}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setTaskData((p) => ({
                        ...p,
                        subtasks: p.subtasks.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 shadow-md"
              >
                {loading ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleExpenseSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  <DollarSign className="w-3.5 h-3.5" />
                  Amount *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={expenseData.amount}
                  onChange={(e) =>
                    setExpenseData((p) => ({ ...p, amount: e.target.value }))
                  }
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500"
                  required
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Date
                </label>
                <input
                  type="date"
                  value={expenseData.date}
                  onChange={(e) =>
                    setExpenseData((p) => ({ ...p, date: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Tag className="w-3.5 h-3.5" />
                Category
              </label>
              <div className="flex flex-wrap gap-2">
                {EXPENSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setExpenseData((p) => ({ ...p, category: cat }))
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      expenseData.category === cat
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <FileText className="w-3.5 h-3.5" />
                Note
              </label>
              <input
                type="text"
                value={expenseData.note}
                onChange={(e) =>
                  setExpenseData((p) => ({ ...p, note: e.target.value }))
                }
                placeholder="e.g., Team lunch, Uber ride, Wi-Fi bill..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 shadow-md"
              >
                {loading ? 'Adding...' : 'Add Expense'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default UnifiedCreateModal;
