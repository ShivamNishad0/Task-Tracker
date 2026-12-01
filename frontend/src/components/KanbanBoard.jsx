import React, { useState } from 'react';
import { Circle, Clock, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import TaskItem from './TaskItem';
import { tasksAPI } from '../api/client';
import { getTaskStatus } from '../utils/taskUtils';

const COLUMNS = [
  {
    id: 'todo',
    title: 'To Do',
    icon: Circle,
    accent: 'text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-400',
  },
  {
    id: 'in-progress',
    title: 'In Progress',
    icon: Clock,
    accent: 'text-amber-600 dark:text-amber-400',
    dot: 'bg-amber-500',
  },
  {
    id: 'done',
    title: 'Done',
    icon: CheckCircle2,
    accent: 'text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
];

const KanbanBoard = ({ tasks = [], onRefresh, onLogout }) => {
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const moveTask = async (taskId, targetStatus) => {
    try {
      await tasksAPI.update(taskId, {
        status: targetStatus,
        completed: targetStatus === 'done',
      });
      onRefresh?.();
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) onLogout?.();
    }
  };

  const handleDrop = (e, colId) => {
    e.preventDefault();
    setDragOverCol(null);
    if (draggedTaskId) {
      moveTask(draggedTaskId, colId);
      setDraggedTaskId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {COLUMNS.map((col, colIndex) => {
        const colTasks = tasks.filter((t) => getTaskStatus(t) === col.id);
        const Icon = col.icon;

        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverCol(col.id);
            }}
            onDragLeave={() => setDragOverCol(null)}
            onDrop={(e) => handleDrop(e, col.id)}
            className={`rounded-2xl p-3.5 border transition-colors min-h-[260px] flex flex-col gap-3 ${
              dragOverCol === col.id
                ? 'bg-violet-50/70 dark:bg-violet-950/30 border-violet-400'
                : 'bg-slate-100/70 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800'
            }`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                <Icon className={`w-4 h-4 ${col.accent}`} />
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {col.title}
                </h3>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                {colTasks.length}
              </span>
            </div>

            {/* Cards */}
            <div className="space-y-2.5 flex-1">
              {colTasks.length === 0 ? (
                <div className="h-28 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs text-slate-400">
                  Drop tasks here
                </div>
              ) : (
                colTasks.map((task) => (
                  <div
                    key={task._id}
                    draggable
                    onDragStart={() => setDraggedTaskId(task._id)}
                    className="cursor-grab active:cursor-grabbing space-y-1.5"
                  >
                    <TaskItem
                      task={task}
                      onRefresh={onRefresh}
                      onLogout={onLogout}
                      compact
                    />
                    {/* Quick column move buttons for touch / fast switching */}
                    <div className="flex items-center justify-end gap-1 px-1">
                      {colIndex > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            moveTask(task._id, COLUMNS[colIndex - 1].id)
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 text-slate-500 hover:text-violet-600 border border-slate-200 dark:border-slate-700"
                        >
                          <ArrowLeft className="w-2.5 h-2.5" />
                          {COLUMNS[colIndex - 1].title}
                        </button>
                      )}
                      {colIndex < COLUMNS.length - 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            moveTask(task._id, COLUMNS[colIndex + 1].id)
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 text-slate-500 hover:text-violet-600 border border-slate-200 dark:border-slate-700"
                        >
                          {COLUMNS[colIndex + 1].title}
                          <ArrowRight className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default KanbanBoard;
