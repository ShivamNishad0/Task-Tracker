import React, { useState } from 'react';
import { Calendar, Edit2, Trash2, Wallet } from 'lucide-react';
import { format } from 'date-fns';
import ExpenseModel from './ExpenseModel';
import { expensesAPI } from '../api/client';

const CATEGORY_STYLES = {
  Food: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  Travel:
    'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800',
  Bills:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  Entertainment:
    'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/50 dark:text-fuchsia-300 dark:border-fuchsia-800',
  Other:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

const ExpenseItem = ({ expense, onRefresh, onLogout }) => {
  const [showEdit, setShowEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const badgeStyle =
    CATEGORY_STYLES[expense.category] || CATEGORY_STYLES.Other;

  const formattedDate = expense.date
    ? format(new Date(expense.date), 'MMM d, yyyy')
    : '';

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await expensesAPI.remove(expense._id);
      onRefresh?.();
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) onLogout?.();
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                ${Number(expense.amount).toFixed(2)}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badgeStyle}`}
              >
                {expense.category}
              </span>
              {expense.source === 'email' && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800">
                  Auto-Synced
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
              {expense.note && (
                <span className="truncate max-w-xs">{expense.note}</span>
              )}
              {formattedDate && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formattedDate}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowEdit(true)}
            className="p-2 rounded-xl text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950/50 transition-colors"
            title="Edit expense"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors disabled:opacity-50"
            title="Delete expense"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <ExpenseModel
        isOpen={showEdit}
        onClose={() => setShowEdit(false)}
        expenseToEdit={expense}
        onSave={() => onRefresh?.()}
        onLogout={onLogout}
      />
    </>
  );
};

export default ExpenseItem;
