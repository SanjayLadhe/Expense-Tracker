import { useMemo, useState } from 'react';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { useApp } from '../../lib/AppContext.jsx';
import { CURRENCY_SYMBOLS, mergeCategories } from '../../lib/categories.js';
import { periodRange, budgetSpent, daysBetween, ymd, uid } from '../../lib/plans.js';
import { CARD, INPUT, BTN, BTN_GHOST, MUTED, TEXT, money } from './styles.js';
import { Field, Bar } from './ui.jsx';

const EMPTY = { name: '', limit: '', period: 'monthly', start: '', end: '', categories: [] };

export default function BudgetsTab() {
  const { extras, expenses, settings, customCategories, dispatch, addToast } = useApp();
  const sym = CURRENCY_SYMBOLS[settings.currency] ?? '₹';
  const cats = useMemo(() => mergeCategories(customCategories), [customCategories]);
  const [form, setForm] = useState(null);
  const today = ymd(new Date());

  const save = () => {
    const limit = parseFloat(form.limit);
    if (!form.name.trim()) return addToast('Give the budget a name', 'error');
    if (!(limit > 0)) return addToast('Enter a limit greater than 0', 'error');
    if (form.period === 'custom' && !(form.start && form.end && form.start <= form.end))
      return addToast('Pick a valid start and end date', 'error');
    const item = { ...form, name: form.name.trim(), limit };
    const list = form.id
      ? extras.budgets.map((b) => (b.id === form.id ? item : b))
      : [...extras.budgets, { ...item, id: uid('bud') }];
    dispatch({ type: 'SET_EXTRAS', payload: { budgets: list } });
    setForm(null);
    addToast(form.id ? 'Budget updated' : 'Budget added');
  };

  const remove = (id) => {
    dispatch({ type: 'SET_EXTRAS', payload: { budgets: extras.budgets.filter((b) => b.id !== id) } });
    addToast('Budget removed');
  };

  const toggleCat = (id) =>
    setForm((f) => ({
      ...f,
      categories: f.categories.includes(id) ? f.categories.filter((c) => c !== id) : [...f.categories, id],
    }));

  return (
    <div className="space-y-4">
      {extras.budgets.length === 0 && !form && (
        <p className={`text-sm ${MUTED}`}>
          No budgets yet. Create one per period (weekly, monthly or a custom date range), optionally limited to some categories.
        </p>
      )}

      {extras.budgets.map((b) => {
        const spent = budgetSpent(b, expenses, today);
        const { start, end } = periodRange(b, today);
        const pct = (spent / b.limit) * 100;
        const left = b.limit - spent;
        const daysLeft = Math.max(0, daysBetween(today, end));
        return (
          <div key={b.id} className={CARD} data-testid="budget-card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className={`font-semibold ${TEXT}`}>{b.name}</p>
                <p className={`text-xs ${MUTED}`}>
                  {b.period} · {start} → {end} ·{' '}
                  {b.categories?.length ? `${b.categories.length} categories` : 'all categories'}
                </p>
              </div>
              <div className="flex gap-1">
                <button type="button" aria-label={`Edit ${b.name}`} onClick={() => setForm(b)} className="rounded-lg p-2 hover:bg-[#3B82F6]/10 text-[#3B82F6]">
                  <Pencil className="size-4" />
                </button>
                <button type="button" aria-label={`Delete ${b.name}`} onClick={() => remove(b.id)} className="rounded-lg p-2 text-red-500 hover:bg-red-500/10">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
            <div className="my-3">
              <Bar pct={pct} over={spent > b.limit} />
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className={TEXT}>
                {money(spent, sym)} <span className={MUTED}>of {money(b.limit, sym)}</span>
              </span>
              <span className={left < 0 ? 'text-red-500' : MUTED}>
                {left < 0 ? `${money(-left, sym)} over` : `${money(left, sym)} left`}
                {daysLeft > 0 && left > 0 ? ` · ${money(left / daysLeft, sym)}/day for ${daysLeft}d` : ''}
              </span>
            </div>
          </div>
        );
      })}

      {form ? (
        <div className={`${CARD} space-y-3`}>
          <Field label="Name">
            <input className={INPUT} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Groceries" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Limit">
              <input className={INPUT} inputMode="decimal" value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} placeholder="5000" />
            </Field>
            <Field label="Period">
              <select className={INPUT} value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })}>
                <option value="weekly">Weekly (Mon–Sun)</option>
                <option value="monthly">Monthly</option>
                <option value="custom">Custom dates</option>
              </select>
            </Field>
          </div>
          {form.period === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start">
                <input type="date" className={INPUT} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
              </Field>
              <Field label="End">
                <input type="date" className={INPUT} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
              </Field>
            </div>
          )}
          <div>
            <p className={`mb-1 text-xs font-medium ${MUTED}`}>Only count these categories (none selected = all)</p>
            <div className="flex flex-wrap gap-2">
              {cats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCat(c.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    form.categories.includes(c.id)
                      ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                      : 'dark:border-[#2D3148] border-gray-300 dark:text-[#F1F5F9] text-gray-800'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" className={BTN} onClick={save}>{form.id ? 'Update budget' : 'Add budget'}</button>
            <button type="button" className={BTN_GHOST} onClick={() => setForm(null)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" className={`${BTN} inline-flex items-center gap-2`} onClick={() => setForm({ ...EMPTY })}>
          <Plus className="size-4" /> New budget
        </button>
      )}
    </div>
  );
}
