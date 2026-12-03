import React, { useMemo, useState } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import {
  filterExpensesByMonth,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/taskUtils';

const COLORS = ['#7c3aed', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'];

const ExpenseChartPage = () => {
  const { expenses = [], budgets = {} } = useOutletContext() || {};
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);

  const monthExpenses = useMemo(
    () => filterExpensesByMonth(expenses, selectedMonth),
    [expenses, selectedMonth]
  );

  const totalExpenses = monthExpenses.reduce(
    (sum, exp) => sum + Number(exp.amount || 0),
    0
  );
  const budget = Number(budgets[selectedMonth] || 0);
  const remainingBudget = Math.max(0, budget - totalExpenses);
  const budgetUsedPercentage =
    budget > 0 ? Math.min(999, (totalExpenses / budget) * 100).toFixed(1) : 0;

  const budgetData = [
    { name: 'Spent', value: totalExpenses, color: '#f43f5e' },
    { name: 'Remaining', value: remainingBudget, color: '#10b981' },
  ];

  const categoryData = useMemo(() => {
    const totals = monthExpenses.reduce((acc, exp) => {
      const cat = exp.category || 'Other';
      acc[cat] = (acc[cat] || 0) + Number(exp.amount || 0);
      return acc;
    }, {});

    return Object.entries(totals).map(([name, value]) => ({
      name,
      value,
      percentage: totalExpenses
        ? ((value / totalExpenses) * 100).toFixed(1)
        : '0',
    }));
  }, [monthExpenses, totalExpenses]);

  const monthlyData = useMemo(() => {
    const map = {};
    expenses.forEach((exp) => {
      if (!exp.date) return;
      try {
        const key = format(new Date(exp.date), 'MMM yyyy');
        map[key] = (map[key] || 0) + Number(exp.amount || 0);
      } catch {
        // ignore invalid dates
      }
    });
    return Object.entries(map).map(([month, total]) => ({ month, total }));
  }, [expenses]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Expense Analytics
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {formatMonthLabel(selectedMonth)} · Spent: ${totalExpenses.toFixed(2)} · Budget: $
            {budget.toFixed(2)} ({budgetUsedPercentage}% used)
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-900"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) =>
                e.target.value && setSelectedMonth(e.target.value)
              }
              className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-200 px-1 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-900"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/expenses')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:text-violet-700 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>
        </div>
      </div>

      {/* Budget Overview */}
      {budget > 0 && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <h3 className="text-base font-bold text-slate-800 dark:text-white mb-4">
            Budget Overview
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={budgetData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {budgetData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  <span>Budget Used</span>
                  <span>{budgetUsedPercentage}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      Number(budgetUsedPercentage) > 100
                        ? 'bg-rose-500'
                        : 'bg-gradient-to-r from-violet-600 to-fuchsia-500'
                    }`}
                    style={{
                      width: `${Math.min(Number(budgetUsedPercentage), 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <div className="flex justify-between">
                  <span>Total Budget</span>
                  <span className="font-bold">${budget.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Spent</span>
                  <span className="font-bold">${totalExpenses.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Remaining</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    ${remainingBudget.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Category & Monthly Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <h3 className="text-base font-bold text-slate-800 dark:text-white mb-4">
            Spending by Category
          </h3>
          {categoryData.length === 0 ? (
            <p className="text-sm text-slate-400 py-16 text-center">
              No expense data available yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  dataKey="value"
                  label={({ name, percentage }) => `${name} (${percentage}%)`}
                >
                  {categoryData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <h3 className="text-base font-bold text-slate-800 dark:text-white mb-4">
            Monthly Spending
          </h3>
          {monthlyData.length === 0 ? (
            <p className="text-sm text-slate-400 py-16 text-center">
              No monthly data available yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
                <Bar dataKey="total" fill="#7c3aed" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExpenseChartPage;
