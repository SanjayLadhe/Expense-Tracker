// Pure helpers for budgets, goals and upcoming items. Dates are local YYYY-MM-DD.

export const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const parseYmd = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export function addDays(s, n) {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

// Calendar-aware: Jan 31 + 1 month = Feb 28/29, not Mar 3.
export function advanceDate(s, frequency) {
  const d = parseYmd(s);
  const day = d.getDate();
  if (frequency === 'weekly') d.setDate(day + 7);
  else if (frequency === 'daily') d.setDate(day + 1);
  else if (frequency === 'monthly' || frequency === 'yearly') {
    d.setDate(1);
    d.setMonth(d.getMonth() + (frequency === 'monthly' ? 1 : 12));
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  }
  return ymd(d);
}

export function periodRange(budget, today = ymd(new Date())) {
  const t = parseYmd(today);
  if (budget.period === 'weekly') {
    const mondayOffset = (t.getDay() + 6) % 7;
    const start = addDays(today, -mondayOffset);
    return { start, end: addDays(start, 6) };
  }
  if (budget.period === 'custom') {
    return { start: budget.start || today, end: budget.end || today };
  }
  const start = ymd(new Date(t.getFullYear(), t.getMonth(), 1));
  const end = ymd(new Date(t.getFullYear(), t.getMonth() + 1, 0));
  return { start, end };
}

export function budgetSpent(budget, expenses, today) {
  const { start, end } = periodRange(budget, today);
  const cats = budget.categories || [];
  return expenses
    .filter((e) => {
      const d = e.date?.slice(0, 10);
      return d >= start && d <= end && (cats.length === 0 || cats.includes(e.category));
    })
    .reduce((s, e) => s + (e.amount || 0), 0);
}

export function daysBetween(a, b) {
  return Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
}

export function dueStatus(nextDate, today = ymd(new Date())) {
  const diff = daysBetween(today, nextDate);
  if (diff < 0) return { label: `Overdue by ${-diff}d`, tone: 'red', diff };
  if (diff === 0) return { label: 'Due today', tone: 'amber', diff };
  return { label: `In ${diff}d`, tone: 'gray', diff };
}

export const uid = (p) => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

// Wallets: an expense in a foreign wallet is stored in the base currency
// (amount * rate) and the original amount is kept in extras.walletMeta.
export function toBase(original, wallet) {
  return Math.round(original * (Number(wallet?.rate) || 1) * 100) / 100;
}

export function walletSpend(walletId, expenses, walletMeta, yearMonth) {
  return expenses
    .filter((e) => e.date?.slice(0, 7) === yearMonth)
    .filter((e) => (walletMeta[e.id]?.walletId ?? 'main') === walletId)
    .reduce((s, e) => s + (walletMeta[e.id]?.original ?? e.amount ?? 0), 0);
}
