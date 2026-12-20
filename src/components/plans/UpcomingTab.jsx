import { useMemo, useState } from 'react';
import { Plus, Trash2, Check, SkipForward } from 'lucide-react';
import { useApp } from '../../lib/AppContext.jsx';
import { CURRENCY_SYMBOLS, mergeCategories } from '../../lib/categories.js';
import { advanceDate, dueStatus, ymd, uid } from '../../lib/plans.js';
import { CARD, INPUT, BTN, BTN_GHOST, MUTED, TEXT, money } from './styles.js';
import { Field } from './ui.jsx';

const FREQS = [
  ['once', 'One time'],
  ['weekly', 'Weekly'],
  ['monthly', 'Monthly'],
  ['yearly', 'Yearly'],
];
const TYPES = [
  ['upcoming', 'Upcoming bill'],
  ['subscription', 'Subscription'],
  ['recurring', 'Recurring'],
];
const TONE = { red: 'text-red-500', amber: 'text-amber-500', gray: '' };

export default function UpcomingTab() {
  const { extras, settings, customCategories, dispatch, addExpense, addToast } = useApp();
  const sym = CURRENCY_SYMBOLS[settings.currency] ?? '₹';
  const cats = useMemo(() => mergeCategories(customCategories), [customCategories]);
  const [form, setForm] = useState(null);
  const today = ymd(new Date());

  const setItems = (upcoming) => dispatch({ type: 'SET_EXTRAS', payload: { upcoming } });
  const active = extras.upcoming.filter((u) => u.active !== false).sort((a, b) => a.nextDate.localeCompare(b.nextDate));
  const monthlyCommit = active
    .filter((u) => u.frequency === 'monthly')
    .reduce((s, u) => s + u.amount, 0);

  const advance = (u) =>
    u.frequency === 'once'
      ? { ...u, active: false }
      : { ...u, nextDate: advanceDate(u.nextDate, u.frequency) };

  const pay = (u) => {
    addExpense({
      id: uid('exp'),
      amount: u.amount,
      category: u.category,
      subCategory: u.subCategory || '',
      date: u.nextDate > today ? today : u.nextDate,
      paymentMode: 'upi',
      note: u.title,
      tags: [u.type],
      isRecurring: u.frequency !== 'once',
      recurringFrequency: u.frequency === 'once' ? null : u.frequency,
      createdAt: new Date().toISOString(),
    });
    setItems(extras.upcoming.map((x) => (x.id === u.id ? advance(u) : x)));
    addToast(`${u.title} marked paid`);
  };

  const skip = (u) => {
    setItems(extras.upcoming.map((x) => (x.id === u.id ? advance(u) : x)));
    addToast(`${u.title} skipped`);
  };

  const save = () => {
    const amount = parseFloat(form.amount);
    if (!form.title.trim()) return addToast('Enter a title', 'error');
    if (!(amount > 0)) return addToast('Enter an amount greater than 0', 'error');
    if (!form.category) return addToast('Pick a category', 'error');
    if (!form.nextDate) return addToast('Pick the next due date', 'error');
    setItems([...extras.upcoming, { ...form, id: uid('up'), title: form.title.trim(), amount, active: true }]);
    setForm(null);
    addToast('Added');
  };

  return (
    <div className="space-y-4">
      {active.length > 0 && monthlyCommit > 0 && (
        <p className={`text-sm ${MUTED}`}>
          Monthly commitments: <span className={`font-semibold ${TEXT}`}>{money(monthlyCommit, sym)}</span>
        </p>
      )}
      {active.length === 0 && !form && (
        <p className={`text-sm ${MUTED}`}>Nothing scheduled. Add bills, subscriptions or recurring payments to get reminded when they're due.</p>
      )}

      {active.map((u) => {
        const st = dueStatus(u.nextDate, today);
        return (
          <div key={u.id} className={CARD} data-testid="upcoming-card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className={`font-semibold ${TEXT}`}>{u.title}</p>
                <p className={`text-xs ${MUTED}`}>
                  {TYPES.find((t) => t[0] === u.type)?.[1]} · {u.frequency} · {cats.find((c) => c.id === u.category)?.name ?? u.category}
                </p>
              </div>
              <p className={`font-semibold tabular-nums ${TEXT}`}>{money(u.amount, sym)}</p>
            </div>
            <p className={`mt-2 text-sm ${TONE[st.tone]} ${st.tone === 'gray' ? MUTED : ''}`}>
              {st.label} · {u.nextDate}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={`${BTN} inline-flex items-center gap-1`} onClick={() => pay(u)}>
                <Check className="size-4" /> Mark paid
              </button>
              <button type="button" className={`${BTN_GHOST} inline-flex items-center gap-1`} onClick={() => skip(u)}>
                <SkipForward className="size-4" /> Skip
              </button>
              <button type="button" aria-label={`Delete ${u.title}`} className="ml-auto rounded-lg p-2 text-red-500 hover:bg-red-500/10" onClick={() => setItems(extras.upcoming.filter((x) => x.id !== u.id))}>
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        );
      })}

      {form ? (
        <div className={`${CARD} space-y-3`}>
          <Field label="Title">
            <input className={INPUT} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Netflix" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount">
              <input className={INPUT} inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="499" />
            </Field>
            <Field label="Next due date">
              <input type="date" className={INPUT} value={form.nextDate} onChange={(e) => setForm({ ...form, nextDate: e.target.value })} />
            </Field>
            <Field label="Type">
              <select className={INPUT} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Repeats">
              <select className={INPUT} value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                {FREQS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Category">
            <select className={INPUT} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value, subCategory: '' })}>
              <option value="">Select category</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <div className="flex gap-2">
            <button type="button" className={BTN} onClick={save}>Add</button>
            <button type="button" className={BTN_GHOST} onClick={() => setForm(null)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className={`${BTN} inline-flex items-center gap-2`}
          onClick={() => setForm({ title: '', amount: '', nextDate: today, type: 'subscription', frequency: 'monthly', category: '', subCategory: '' })}
        >
          <Plus className="size-4" /> New upcoming item
        </button>
      )}
    </div>
  );
}
