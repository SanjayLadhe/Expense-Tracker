import { useState } from 'react';
import { Plus, Trash2, RefreshCw } from 'lucide-react';
import { useApp } from '../../lib/AppContext.jsx';
import { CURRENCY_SYMBOLS } from '../../lib/categories.js';
import { walletSpend, uid } from '../../lib/plans.js';
import { CARD, INPUT, BTN, BTN_GHOST, MUTED, TEXT, money } from './styles.js';
import { Field } from './ui.jsx';

export default function WalletsTab() {
  const { extras, expenses, settings, selectedMonth, dispatch, addToast } = useApp();
  const base = settings.currency ?? 'INR';
  const baseSym = CURRENCY_SYMBOLS[base] ?? '₹';
  const [form, setForm] = useState(null);

  const setWallets = (wallets) => dispatch({ type: 'SET_EXTRAS', payload: { wallets } });

  const fetchRate = async () => {
    if (form.currency === base) return setForm({ ...form, rate: '1' });
    try {
      const r = await fetch(`https://api.frankfurter.dev/v1/latest?base=${form.currency}&symbols=${base}`);
      const j = await r.json();
      const rate = j?.rates?.[base];
      if (!rate) throw new Error('no rate');
      setForm((f) => ({ ...f, rate: String(rate) }));
      addToast(`1 ${form.currency} = ${rate} ${base}`);
    } catch {
      addToast('Could not fetch a live rate. Enter it manually.', 'error');
    }
  };

  const save = () => {
    const rate = form.currency === base ? 1 : parseFloat(form.rate);
    if (!form.name.trim()) return addToast('Give the wallet a name', 'error');
    if (!(rate > 0)) return addToast(`Enter the rate (1 ${form.currency} = ? ${base})`, 'error');
    setWallets([...extras.wallets, { id: uid('w'), name: form.name.trim(), currency: form.currency, rate }]);
    setForm(null);
    addToast('Wallet added');
  };

  const rows = [
    { id: 'main', name: 'Main wallet', currency: base, rate: 1 },
    ...extras.wallets,
  ];

  return (
    <div className="space-y-4">
      <p className={`text-sm ${MUTED}`}>
        Everything is totalled in {base}. Spending from a foreign wallet is converted at the rate you set when you log it.
      </p>
      {rows.map((w) => {
        const sym = CURRENCY_SYMBOLS[w.currency] ?? `${w.currency} `;
        const spent = walletSpend(w.id, expenses, extras.walletMeta, selectedMonth);
        return (
          <div key={w.id} className={CARD} data-testid="wallet-card">
            <div className="flex items-start justify-between">
              <div>
                <p className={`font-semibold ${TEXT}`}>{w.name}</p>
                <p className={`text-xs ${MUTED}`}>
                  {w.currency}
                  {w.id !== 'main' && w.currency !== base ? ` · 1 ${w.currency} = ${w.rate} ${base}` : ''}
                </p>
              </div>
              {w.id !== 'main' && (
                <button type="button" aria-label={`Delete ${w.name}`} className="rounded-lg p-2 text-red-500 hover:bg-red-500/10" onClick={() => { setWallets(extras.wallets.filter((x) => x.id !== w.id)); addToast('Wallet removed'); }}>
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
            <p className={`mt-2 text-sm ${MUTED}`}>
              This month: <span className={`font-semibold ${TEXT}`}>{money(spent, sym)}</span>
              {w.currency !== base && <span> (≈ {money(spent * w.rate, baseSym)})</span>}
            </p>
          </div>
        );
      })}

      {form ? (
        <div className={`${CARD} space-y-3`}>
          <Field label="Wallet name">
            <input className={INPUT} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Travel USD" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Currency">
              <select className={INPUT} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value, rate: '' })}>
                {Object.keys(CURRENCY_SYMBOLS).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            {form.currency !== base && (
              <Field label={`1 ${form.currency} = ? ${base}`}>
                <div className="flex gap-2">
                  <input className={INPUT} inputMode="decimal" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} placeholder="83.5" />
                  <button type="button" aria-label="Fetch live rate" className={BTN_GHOST} onClick={fetchRate}><RefreshCw className="size-4" /></button>
                </div>
              </Field>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" className={BTN} onClick={save}>Add wallet</button>
            <button type="button" className={BTN_GHOST} onClick={() => setForm(null)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" className={`${BTN} inline-flex items-center gap-2`} onClick={() => setForm({ name: '', currency: 'USD', rate: '' })}>
          <Plus className="size-4" /> New wallet
        </button>
      )}
    </div>
  );
}
