import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Edit2,
  Trash2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import TaskModel from './TaskModel';
import { tasksAPI } from '../api/client';
import {
  formatDueDate,
  getCategoryMeta,
  getPriorityMeta,
  isTaskCompleted,
  isTaskOverdue,
} from '../utils/taskUtils';

const TaskItem = ({
  task,
  onRefresh,
  onLogout,
  showCompleteCheckbox = true,
  compact = false,
}) => {
  const [isCompleted, setIsCompleted] = useState(isTaskCompleted(task));
  const [subtasks, setSubtasks] = useState(
    Array.isArray(task.subtasks) ? task.subtasks : []
  );
  const [expanded, setExpanded] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    setIsCompleted(isTaskCompleted(task));
    setSubtasks(Array.isArray(task.subtasks) ? task.subtasks : []);
  }, [task]);

  const priorityMeta = getPriorityMeta(task.priority);
  const categoryMeta = getCategoryMeta(task.category);
  const dueLabel = formatDueDate(task.dueDate);
  const overdue = isTaskOverdue(task.dueDate, isCompleted);

  const completedSubtasks = subtasks.filter((s) => s.completed).length;
  const subtaskPct = subtasks.length
    ? Math.round((completedSubtasks / subtasks.length) * 100)
    : 0;

  const handleComplete = async () => {
    if (toggling) return;
    setToggling(true);
    const nextCompleted = !isCompleted;
    try {
      await tasksAPI.update(task._id, {
        completed: nextCompleted,
        status: nextCompleted ? 'done' : 'todo',
      });
      setIsCompleted(nextCompleted);
      if (nextCompleted) {
        setCelebrating(true);
        setTimeout(() => setCelebrating(false), 900);
      }
      onRefresh?.();
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) onLogout?.();
    } finally {
      setToggling(false);
    }
  };

  const handleToggleSubtask = async (idx) => {
    const next = subtasks.map((st, i) =>
      i === idx ? { ...st, completed: !st.completed } : st
    );
    setSubtasks(next);
    try {
      await tasksAPI.update(task._id, { subtasks: next });
      onRefresh?.();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await tasksAPI.remove(task._id);
      onRefresh?.();
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) onLogout?.();
      setDeleting(false);
    }
  };

  return (
    <>
      <div
        className={`group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 border-l-4 ${
          isCompleted ? 'border-l-emerald-500 opacity-85' : priorityMeta.accent
        } ${compact ? 'p-3.5' : 'p-4 sm:p-5'} shadow-xs hover:shadow-md hover:border-slate-300/80 dark:hover:border-slate-700 transition-all duration-200 ${
          celebrating ? 'ring-2 ring-emerald-400/70 scale-[1.01]' : ''
        }`}
      >
        {celebrating && (
          <div className="absolute -top-2 right-4 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-bold shadow-md animate-bounce">
            <Sparkles className="w-3 h-3" />
            Done!
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          {/* Left: Checkbox + Content */}
          <div className="flex items-start gap-3 min-w-0 flex-1">
            {showCompleteCheckbox && (
              <button
                type="button"
                onClick={handleComplete}
                disabled={toggling}
                aria-label={
                  isCompleted ? 'Mark as pending' : 'Mark as completed'
                }
                className="mt-0.5 shrink-0 text-slate-300 dark:text-slate-600 hover:text-violet-600 transition-colors disabled:opacity-50"
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-50 dark:fill-emerald-950" />
                ) : (
                  <Circle className="w-5 h-5" />
                )}
              </button>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  className={`${
                    compact ? 'text-sm' : 'text-sm sm:text-base'
                  } font-semibold leading-snug break-words ${
                    isCompleted
                      ? 'text-slate-400 dark:text-slate-500 line-through'
                      : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {task.title}
                </h3>

                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${priorityMeta.badge}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${priorityMeta.dot}`}
                  />
                  {priorityMeta.label}
                </span>

                {task.category && task.category !== 'General' && (
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${categoryMeta.badge}`}
                  >
                    #{task.category}
                  </span>
                )}
              </div>

              {task.description && (
                <p
                  className={`text-xs sm:text-sm mt-1 leading-relaxed line-clamp-2 ${
                    isCompleted
                      ? 'text-slate-400 dark:text-slate-500'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {task.description}
                </p>
              )}

              {/* Metadata + Subtasks progress */}
              {(dueLabel || subtasks.length > 0) && (
                <div className="flex items-center flex-wrap gap-2.5 mt-2.5">
                  {dueLabel && (
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-lg ${
                        overdue
                          ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                          : dueLabel === 'Today'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {overdue ? (
                        <AlertCircle className="w-3 h-3" />
                      ) : (
                        <Calendar className="w-3 h-3" />
                      )}
                      {overdue ? `Overdue · ${dueLabel}` : dueLabel}
                    </span>
                  )}

                  {subtasks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpanded((p) => !p)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50 px-2.5 py-0.5 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-colors"
                    >
                      <span>
                        {completedSubtasks}/{subtasks.length} steps ({subtaskPct}%)
                      </span>
                      {expanded ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </div>
              )}

              {/* Expandable Subtasks */}
              {expanded && subtasks.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  {subtasks.map((st, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={!!st.completed}
                        onChange={() => handleToggleSubtask(idx)}
                        className="h-3.5 w-3.5 accent-violet-600 rounded"
                      />
                      <span
                        className={
                          st.completed ? 'line-through text-slate-400' : ''
                        }
                      >
                        {st.title}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-0.5 shrink-0 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950/50 transition-colors"
              title="Edit task"
              aria-label="Edit task"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors disabled:opacity-50"
              title="Delete task"
              aria-label="Delete task"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <TaskModel
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        taskToEdit={task}
        onSave={() => onRefresh?.()}
        onLogout={onLogout}
      />
    </>
  );
};

export default TaskItem;
