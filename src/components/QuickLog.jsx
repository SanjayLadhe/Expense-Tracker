import { useEffect, useMemo, useRef, useState } from 'react';
import { Delete, Check, Undo2 } from 'lucide-react';
import { useApp } from '../lib/AppContext.jsx';
import { CURRENCY_SYMBOLS, mergeCategories, evaluateExpression } from '../lib/categories.js';
import { getQuickLink } from '../lib/quickLink.js';
import { toBase } from '../lib/plans.js';
import IconRenderer from './IconRenderer.jsx';

function localISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];
const OPS = ['+', '-', '×', '÷'];

export default function QuickLog() {
  const { settings, customCategories, extras, addExpense, addToast, dispatch } = useApp();
  const categories = useMemo(() => mergeCategories(customCategories), [customCategories]);
  const [walletId, setWalletId] = useState('main');
  const wallet = extras.wallets.find((w) => w.id === walletId);
  const symbol = CURRENCY_SYMBOLS[wallet?.currency ?? settings.currency] ?? '₹';

  const [link] = useState(getQuickLink);
  const [amount, setAmount] = useState(link?.amount ?? '');
  const [categoryId, setCategoryId] = useState(
    categories.some((c) => c.id === link?.category) ? link.category : '',
  );
  const [subCategory, setSubCategory] = useState(link?.subCategory ?? '');
  const [date, setDate] = useState(localISO(0));
  const [credit, setCredit] = useState(Boolean(link?.credit));
  const [note, setNote] = useState(link?.note ?? '');

  const subs = categories.find((c) => c.id === categoryId)?.subCategories ?? [];
  const result = evaluateExpression(amount);
  const isExpr = /[+\-×÷]/.test(amount.replace(/^-/, ''));

  const save = (value = result, catId = categoryId) => {
    if (!(value > 0)) return addToast('Enter an amount greater than 0', 'error');
    if (!catId) return addToast('Pick a category', 'error');
    const id = `exp_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const signed = credit ? -value : value;
    if (wallet) {
      dispatch({
        type: 'SET_EXTRAS',
        payload: {
          walletMeta: { ...extras.walletMeta, [id]: { walletId: wallet.id, original: signed, currency: wallet.currency } },
        },
      });
    }
    addExpense({
      id,
      amount: wallet ? toBase(signed, wallet) : signed,
      category: catId,
      subCategory: catId === categoryId ? subCategory : link?.subCategory ?? '',
      date,
      paymentMode: 'upi',
      note: note.trim(),
      tags: [],
      isRecurring: false,
      recurringFrequency: null,
      createdAt: new Date().toISOString(),
    });
    addToast(credit ? 'Credit saved' : 'Expense saved!');
    setAmount('');
    setNote('');
    setCredit(false);
    setCategoryId('');
    setSubCategory('');
  };

  // Shortcut asked for an instant save and supplied everything needed.
  const autoSaved = useRef(false);
  useEffect(() => {
    if (autoSaved.current || !link?.save) return;
    const value = evaluateExpression(link.amount);
    if (value > 0 && categories.some((c) => c.id === link.category)) {
      autoSaved.current = true;
      save(value, link.category);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const press = (k) => {
    if (k === 'del') return setAmount((a) => a.slice(0, -1));
    if (k === '.' && /\.\d*$/.test(amount)) return;
    setAmount((a) => a + k);
  };

  const chip = (active) =>
    `rounded-full border px-4 py-2 text-sm font-medium transition-all ${
      active
        ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
        : 'dark:bg-[#1A1D28] bg-gray-50 dark:border-[#2D3148] border-gray-300 dark:text-[#F1F5F9] text-gray-800'
    }`;

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-6 pb-28">
      <div className="text-center">
        <p className="text-sm dark:text-[#9CA3AF] text-gray-500">{credit ? 'Credit / refund' : 'How much?'}</p>
        <p className="mt-1 text-5xl font-semibold tabular-nums dark:text-[#F1F5F9] text-gray-900">
          {credit ? '−' : ''}
          {symbol}
          {amount || '0'}
        </p>
        <p className="h-5 text-sm dark:text-[#9CA3AF] text-gray-500">
          {isExpr && (result != null ? `= ${symbol}${result}` : 'Incomplete')}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {[['Today', localISO(0)], ['Yesterday', localISO(-1)]].map(([label, d]) => (
          <button key={label} type="button" onClick={() => setDate(d)} className={chip(date === d)}>
            {label}
          </button>
        ))}
        <input
          type="date"
          value={date}
          max={localISO(0)}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          className="rounded-full border px-3 py-2 text-sm dark:bg-[#1A1D28] bg-gray-50 dark:border-[#2D3148] border-gray-300 dark:text-[#F1F5F9] text-gray-800 [color-scheme:dark]"
        />
        <button type="button" onClick={() => setCredit((v) => !v)} className={chip(credit)}>
          <Undo2 className="mr-1 inline size-4" aria-hidden />
          Credit
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setCategoryId(c.id);
              setSubCategory('');
            }}
            className={`flex shrink-0 items-center gap-2 ${chip(categoryId === c.id)}`}
          >
            <IconRenderer name={c.icon} size={16} style={{ color: categoryId === c.id ? '#fff' : c.color }} />
            {c.name}
          </button>
        ))}
      </div>

      {extras.wallets.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Wallet">
          {[{ id: 'main', name: 'Main', currency: settings.currency }, ...extras.wallets].map((w) => (
            <button key={w.id} type="button" onClick={() => setWalletId(w.id)} className={`shrink-0 ${chip(walletId === w.id)}`}>
              {w.name} · {w.currency}
            </button>
          ))}
        </div>
      )}

      {subs.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {subs.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSubCategory(subCategory === s ? '' : s)}
              className={`shrink-0 ${chip(subCategory === s)}`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Add note"
        className="w-full rounded-xl border px-4 py-3 outline-none focus:ring-2 focus:ring-[#3B82F6] dark:bg-[#1A1D28] bg-gray-50 dark:border-[#2D3148] border-gray-300 dark:text-[#F1F5F9] text-gray-900"
      />

      <div className="grid grid-cols-4 gap-2">
        {KEYS.map((k, i) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            aria-label={k === 'del' ? 'Backspace' : k}
            className="col-span-1 flex h-14 items-center justify-center rounded-xl text-xl font-semibold dark:bg-[#222536] bg-white border dark:border-[#2D3148] border-gray-200 dark:text-[#F1F5F9] text-gray-900 active:scale-95"
            style={{ gridColumn: i % 3 === 0 ? 1 : undefined }}
          >
            {k === 'del' ? <Delete className="size-5" /> : k}
          </button>
        ))}
        {OPS.map((op, i) => (
          <button
            key={op}
            type="button"
            onClick={() => amount && setAmount((a) => a + op)}
            aria-label={`Operator ${op}`}
            className="flex h-14 items-center justify-center rounded-xl text-xl font-semibold bg-[#3B82F6]/15 text-[#3B82F6] active:scale-95"
            style={{ gridColumn: 4, gridRow: i + 1 }}
          >
            {op}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          if (isExpr && result != null && !categoryId) return setAmount(String(result));
          save();
        }}
        className="flex items-center justify-center gap-2 rounded-xl bg-[#3B82F6] py-4 text-lg font-semibold text-white hover:bg-[#2563EB]"
      >
        <Check className="size-5" aria-hidden /> Save
      </button>
      <button
        type="button"
        onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'dashboard' })}
        className="text-sm dark:text-[#9CA3AF] text-gray-500"
      >
        Back to dashboard
      </button>
    </div>
  );
}
