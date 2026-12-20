import { useState } from 'react';
import { Plus, Trash2, PiggyBank } from 'lucide-react';
import { useApp } from '../../lib/AppContext.jsx';
import { CURRENCY_SYMBOLS } from '../../lib/categories.js';
import { daysBetween, ymd, uid } from '../../lib/plans.js';
import { CARD, INPUT, BTN, BTN_GHOST, MUTED, TEXT, money } from './styles.js';
import { Field, Bar } from './ui.jsx';

export default function GoalsTab() {
  const { extras, settings, dispatch, addToast } = useApp();
  const sym = CURRENCY_SYMBOLS[settings.currency] ?? '₹';
  const [form, setForm] = useState(null);
  const [adding, setAdding] = useState({});
  const today = ymd(new Date());

  const setGoals = (goals) => dispatch({ type: 'SET_EXTRAS', payload: { goals } });

  const save = () => {
    const target = parseFloat(form.target);
    if (!form.name.trim()) return addToast('Give the goal a name', 'error');
    if (!(target > 0)) return addToast('Enter a target greater than 0', 'error');
    setGoals([...extras.goals, { id: uid('goal'), name: form.name.trim(), target, saved: 0, targetDate: form.targetDate }]);
    setForm(null);
    addToast('Goal added');
  };

  const contribute = (g, sign) => {
    const v = parseFloat(adding[g.id]);
    if (!(v > 0)) return addToast('Enter an amount', 'error');
    setGoals(extras.goals.map((x) => (x.id === g.id ? { ...x, saved: Math.max(0, x.saved + sign * v) } : x)));
    setAdding((a) => ({ ...a, [g.id]: '' }));
  };

  return (
    <div className="space-y-4">
      {extras.goals.length === 0 && !form && (
        <p className={`text-sm ${MUTED}`}>No goals yet. Set a target, then add money towards it as you save.</p>
      )}
      {extras.goals.map((g) => {
        const pct = (g.saved / g.target) * 100;
        const remaining = Math.max(0, g.target - g.saved);
        const days = g.targetDate ? daysBetween(today, g.targetDate) : null;
        const months = days != null && days > 0 ? Math.max(1, Math.ceil(days / 30)) : null;
        return (
          <div key={g.id} className={CARD} data-testid="goal-card">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <PiggyBank className="size-5 text-[#3B82F6]" aria-hidden />
                <p className={`font-semibold ${TEXT}`}>{g.name}</p>
              </div>
              <button type="button" aria-label={`Delete ${g.name}`} className="rounded-lg p-2 text-red-500 hover:bg-red-500/10" onClick={() => { setGoals(extras.goals.filter((x) => x.id !== g.id)); addToast('Goal removed'); }}>
                <Trash2 className="size-4" />
              </button>
            </div>
            <div className="my-3"><Bar pct={pct} over={false} /></div>
            <p className={`text-sm ${TEXT}`}>
              {money(g.saved, sym)} <span className={MUTED}>of {money(g.target, sym)} ({Math.min(100, Math.round(pct))}%)</span>
            </p>
            {remaining === 0 ? (
              <p className="mt-1 text-sm text-green-500">Goal reached 🎉</p>
            ) : (
              g.targetDate && (
                <p className={`mt-1 text-xs ${MUTED}`}>
                  {days < 0
                    ? `Target date passed ${-days}d ago`
                    : months
                      ? `Save about ${money(remaining / months, sym)}/month to reach it by ${g.targetDate}`
                      : 'Target date is today'}
                </p>
              )
            )}
            <div className="mt-3 flex gap-2">
              <input className={INPUT} inputMode="decimal" placeholder="Amount" aria-label={`Amount for ${g.name}`} value={adding[g.id] ?? ''} onChange={(e) => setAdding({ ...adding, [g.id]: e.target.value })} />
              <button type="button" className={BTN} onClick={() => contribute(g, 1)}>Add</button>
              <button type="button" className={BTN_GHOST} onClick={() => contribute(g, -1)}>Take</button>
            </div>
          </div>
        );
      })}

      {form ? (
        <div className={`${CARD} space-y-3`}>
          <Field label="Goal name">
            <input className={INPUT} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. New laptop" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target amount">
              <input className={INPUT} inputMode="decimal" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
            </Field>
            <Field label="Target date (optional)">
              <input type="date" className={INPUT} value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
            </Field>
          </div>
          <div className="flex gap-2">
            <button type="button" className={BTN} onClick={save}>Add goal</button>
            <button type="button" className={BTN_GHOST} onClick={() => setForm(null)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" className={`${BTN} inline-flex items-center gap-2`} onClick={() => setForm({ name: '', target: '', targetDate: '' })}>
          <Plus className="size-4" /> New goal
        </button>
      )}
    </div>
  );
}
