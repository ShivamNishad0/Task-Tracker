import { format, isPast, isToday, isTomorrow, parseISO, subDays } from 'date-fns';

export const isTaskCompleted = (task) => {
  if (!task) return false;
  if (task.status === 'done') return true;
  const val =
    typeof task.completed === 'string'
      ? task.completed.toLowerCase().trim()
      : task.completed;
  return val === true || val === 1 || val === 'yes' || val === 'completed';
};

export const getTaskStatus = (task) => {
  if (isTaskCompleted(task)) return 'done';
  if (task?.status === 'in-progress') return 'in-progress';
  return 'todo';
};

export const CATEGORIES = [
  { id: 'General', badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  { id: 'Work', badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300' },
  { id: 'Personal', badge: 'bg-pink-50 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300' },
  { id: 'Study', badge: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300' },
  { id: 'Urgent', badge: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300' },
];

export const getCategoryMeta = (category) => {
  const found = CATEGORIES.find(
    (c) => c.id.toLowerCase() === (category || 'General').toLowerCase()
  );
  return found || CATEGORIES[0];
};

export const PRIORITY_META = {
  low: {
    label: 'Low',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    dot: 'bg-emerald-500',
    accent: 'border-l-emerald-500',
    weight: 1,
  },
  medium: {
    label: 'Medium',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    dot: 'bg-amber-500',
    accent: 'border-l-amber-500',
    weight: 2,
  },
  high: {
    label: 'High',
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
    dot: 'bg-rose-500',
    accent: 'border-l-rose-500',
    weight: 3,
  },
};

export const getPriorityMeta = (priority) => {
  const key = priority?.toLowerCase?.();
  return (
    PRIORITY_META[key] || {
      label: priority || 'Normal',
      badge: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      dot: 'bg-slate-400',
      accent: 'border-l-slate-400',
      weight: 0,
    }
  );
};

export const formatDueDate = (dueDate) => {
  if (!dueDate) return null;
  try {
    const date = typeof dueDate === 'string' ? parseISO(dueDate) : new Date(dueDate);
    if (Number.isNaN(date.getTime())) return null;
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    return format(date, 'MMM d, yyyy');
  } catch {
    return null;
  }
};

export const isTaskOverdue = (dueDate, completed) => {
  if (!dueDate || completed) return false;
  try {
    const date = typeof dueDate === 'string' ? parseISO(dueDate) : new Date(dueDate);
    if (Number.isNaN(date.getTime())) return false;
    return isPast(date) && !isToday(date);
  } catch {
    return false;
  }
};

export const sortTasks = (tasks, sortBy = 'newest') => {
  return [...tasks].sort((a, b) => {
    if (sortBy === 'oldest') {
      return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
    }
    if (sortBy === 'priority') {
      return (
        getPriorityMeta(b.priority).weight - getPriorityMeta(a.priority).weight
      );
    }
    if (sortBy === 'dueDate') {
      const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
      const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
      return da - db;
    }
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });
};

export const parseNaturalLanguageTask = (rawText) => {
  let title = rawText.trim();
  let priority = 'Medium';
  let category = 'General';
  let dueDate = new Date().toISOString().split('T')[0];

  // Priority extraction
  if (/\b(high\s*priority|high|urgent|asap)\b/i.test(title)) {
    priority = 'High';
    title = title.replace(/\b(high\s*priority|high|urgent|asap)\b/gi, '');
  } else if (/\b(low\s*priority|low)\b/i.test(title)) {
    priority = 'Low';
    title = title.replace(/\b(low\s*priority|low)\b/gi, '');
  } else if (/\b(medium\s*priority|medium)\b/i.test(title)) {
    priority = 'Medium';
    title = title.replace(/\b(medium\s*priority|medium)\b/gi, '');
  }

  // Category hashtag extraction (#work, #personal, #study, #urgent)
  const tagMatch = title.match(/#(work|personal|study|urgent|general)/i);
  if (tagMatch) {
    category =
      tagMatch[1].charAt(0).toUpperCase() + tagMatch[1].slice(1).toLowerCase();
    title = title.replace(tagMatch[0], '');
  }

  // Due date extraction
  const today = new Date();
  if (/\btomorrow\b/i.test(title)) {
    const d = new Date(today);
    d.setDate(today.getDate() + 1);
    dueDate = d.toISOString().split('T')[0];
    title = title.replace(/\btomorrow\b/gi, '');
  } else if (/\bnext\s*week\b/i.test(title)) {
    const d = new Date(today);
    d.setDate(today.getDate() + 7);
    dueDate = d.toISOString().split('T')[0];
    title = title.replace(/\bnext\s*week\b/gi, '');
  } else if (/\btoday\b/i.test(title)) {
    dueDate = today.toISOString().split('T')[0];
    title = title.replace(/\btoday\b/gi, '');
  }

  title = title.replace(/\s+/g, ' ').trim();
  return {
    title: title || rawText.trim(),
    priority,
    category,
    dueDate,
    status: 'todo',
    completed: false,
  };
};

export const getWeeklyStats = (tasks) => {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const date = subDays(new Date(), i);
    const key = format(date, 'yyyy-MM-dd');
    const label = format(date, 'EEE');
    const dayTasks = tasks.filter((t) => {
      const ref = t.dueDate || t.createdAt;
      if (!ref) return false;
      try {
        return format(new Date(ref), 'yyyy-MM-dd') === key;
      } catch {
        return false;
      }
    });
    const completed = dayTasks.filter(isTaskCompleted).length;
    const total = dayTasks.length;
    days.push({ label, total, completed });
  }
  return days;
};

export const detectQuickAddIntent = (rawText) => {
  const text = rawText.trim();
  if (!text) return { type: 'task', payload: null };

  // Detect currency/amount patterns like "$25", "₹500", "spent 120", "rs 50"
  const amountMatch = text.match(
    /(?:[$₹]\s*(\d+(?:\.\d{1,2})?))|(?:(?:spent|paid|expense|rs\.?)\s+(\d+(?:\.\d{1,2})?))/i
  );

  if (amountMatch) {
    const amount = parseFloat(amountMatch[1] || amountMatch[2]);
    if (amount > 0) {
      let note = text.replace(amountMatch[0], '');
      let category = 'Other';
      const catMatch = note.match(
        /#?(food|travel|bills|entertainment|other)/i
      );
      if (catMatch) {
        category =
          catMatch[1].charAt(0).toUpperCase() +
          catMatch[1].slice(1).toLowerCase();
        note = note.replace(new RegExp(`#?${catMatch[1]}`, 'i'), '');
      }
      note = note.replace(/\s+/g, ' ').trim();
      return {
        type: 'expense',
        payload: {
          amount,
          category,
          note: note || category,
          date: new Date().toISOString().split('T')[0],
        },
      };
    }
  }

  return {
    type: 'task',
    payload: parseNaturalLanguageTask(text),
  };
};

export const getCurrentMonthKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export const shiftMonthKey = (monthKey, delta) => {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const formatMonthLabel = (monthKey) => {
  try {
    const [y, m] = monthKey.split('-').map(Number);
    return format(new Date(y, m - 1, 1), 'MMMM yyyy');
  } catch {
    return monthKey;
  }
};

export const filterExpensesByMonth = (expenses = [], monthKey) => {
  if (!monthKey) return expenses;
  const [y, m] = monthKey.split('-').map(Number);
  const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
  const end = new Date(y, m, 0, 23, 59, 59, 999);

  return expenses.filter((exp) => {
    const raw = exp.date || exp.createdAt;
    if (!raw) return false;
    const d = new Date(raw);
    return d >= start && d <= end;
  });
};
