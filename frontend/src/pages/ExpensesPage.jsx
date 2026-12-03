import React, { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  Plus,
  Search,
  DollarSign,
  TrendingDown,
  PiggyBank,
  Receipt,
  PieChart,
  Mail,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from 'lucide-react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import ExpenseItem from '../components/ExpenseItem';
import ExpenseModel from '../components/ExpenseModel';
import BankSyncModal from '../components/BankSyncModal';
import {
  filterExpensesByMonth,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/taskUtils';

const CATEGORIES = ['All', 'Food', 'Travel', 'Bills', 'Entertainment', 'Other'];

const ExpensesPage = () => {
  const {
    expenses = [],
    budgets = {},
    saveMonthlyBudget = () => {},
    refreshExpenses = () => {},
    onLogout,
  } = useOutletContext() || {};
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);
  const [showModal, setShowModal] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const budget = Number(budgets[selectedMonth] || 0);
  const [budgetInput, setBudgetInput] = useState(
    () => (budgets[selectedMonth] ? String(budgets[selectedMonth]) : '')
  );

  useEffect(() => {
    setBudgetInput(budgets[selectedMonth] ? String(budgets[selectedMonth]) : '');
  }, [selectedMonth, budgets]);

  useEffect(() => {
    const gmailParam = searchParams.get('gmail');
    if (gmailParam === 'connected') {
      toast.success('Gmail connected! Bank debit auto-sync is now active.');
      setShowSyncModal(true);
      setSearchParams({}, { replace: true });
    } else if (gmailParam === 'error') {
      toast.error('Gmail connection failed. Please try again.');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const monthExpenses = useMemo(
    () => filterExpensesByMonth(expenses, selectedMonth),
    [expenses, selectedMonth]
  );

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [monthExpenses]
  );

  const remaining = budget > 0 ? budget - totalSpent : 0;

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthExpenses.filter((exp) => {
      if (categoryFilter !== 'All' && exp.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const noteMatch = exp.note?.toLowerCase().includes(q);
        const catMatch = exp.category?.toLowerCase().includes(q);
        if (!noteMatch && !catMatch) return false;
      }
      return true;
    });
  }, [monthExpenses, categoryFilter, searchQuery]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    const val = parseFloat(budgetInput);
    if (!Number.isNaN(val) && val >= 0) {
      await saveMonthlyBudget(selectedMonth, val);
      toast.success(`Budget updated for ${formatMonthLabel(selectedMonth)}`);
    }
  };

  return (
    <div className="space-y-5">
      <ToastContainer position="top-center" autoClose={3000} hideProgressBar />
      {/* Header */}
      <div className="flex flex-col gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
                Expense Tracker
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Monitor spending, manage budget, and view category analytics
            </p>
          </div>

          <div className="grid grid-cols-3 sm:flex sm:items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSyncModal(true)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 hover:bg-violet-100 dark:hover:bg-violet-900/50 text-xs sm:text-sm font-semibold transition-colors"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span className="truncate">Mail Sync</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/expenses/charts')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold transition-colors"
            >
              <PieChart className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
              <span className="truncate">Charts</span>
            </button>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs sm:text-sm font-semibold shadow-md shadow-violet-500/25 hover:opacity-95 transition-all"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="truncate">Add</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs min-w-0">
          <div className="flex items-center justify-between mb-2 gap-1">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              Total Spent
            </span>
            <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shrink-0">
              <TrendingDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
            ${totalSpent.toFixed(2)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs min-w-0">
          <div className="flex items-center justify-between mb-2 gap-1">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              Budget
            </span>
            <div className="p-1.5 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 shrink-0">
              <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
            ${budget.toFixed(2)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs min-w-0">
          <div className="flex items-center justify-between mb-2 gap-1">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              Remaining
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
              <PiggyBank className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p
            className={`text-lg sm:text-2xl font-extrabold truncate ${
              remaining < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            ${remaining.toFixed(2)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs min-w-0">
          <div className="flex items-center justify-between mb-2 gap-1">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              Transactions
            </span>
            <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
              <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
            {monthExpenses.length}
          </p>
        </div>
      </div>

      {/* Month Selector & Monthly Budget Setter */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs min-w-0">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-violet-600 shrink-0"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center gap-2 min-w-0 flex-1">
            <Calendar className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) =>
                e.target.value && setSelectedMonth(e.target.value)
              }
              className="bg-transparent text-xs sm:text-sm font-bold text-slate-800 dark:text-white focus:outline-none cursor-pointer min-w-0 max-w-full"
            />
          </div>

          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-violet-600 shrink-0"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSaveBudget}
          className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs min-w-0"
        >
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
              Budget · {formatMonthLabel(selectedMonth)}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              From 1st of month · Edit anytime
            </p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="number"
              min="0"
              step="0.01"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              placeholder="1000"
              className="flex-1 sm:w-28 min-w-0 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-violet-600 text-white text-xs font-semibold hover:opacity-90 transition-opacity shrink-0"
            >
              Save
            </button>
          </div>
        </form>
      </div>

      {/* Search & Category Filter */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search expenses by note or category..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
                categoryFilter === cat
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Expense List */}
      <div className="space-y-3">
        {filteredExpenses.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto mb-3">
              <Wallet className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              No expenses recorded
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
              Add your first expense to start tracking your spending.
            </p>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Expense
            </button>
          </div>
        ) : (
          filteredExpenses.map((exp) => (
            <ExpenseItem
              key={exp._id}
              expense={exp}
              onRefresh={refreshExpenses}
              onLogout={onLogout}
            />
          ))
        )}
      </div>

      <ExpenseModel
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSave={() => refreshExpenses()}
        onLogout={onLogout}
      />

      <BankSyncModal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
        onImported={() => refreshExpenses()}
      />
    </div>
  );
};

export default ExpensesPage;
