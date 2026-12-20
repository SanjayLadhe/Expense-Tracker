import { useState } from 'react';
import { useApp } from '../lib/AppContext.jsx';
import BudgetsTab from './plans/BudgetsTab.jsx';
import GoalsTab from './plans/GoalsTab.jsx';
import UpcomingTab from './plans/UpcomingTab.jsx';
import WalletsTab from './plans/WalletsTab.jsx';

const TABS = [
  { id: 'budgets', label: 'Budgets', Cmp: BudgetsTab },
  { id: 'goals', label: 'Goals', Cmp: GoalsTab },
  { id: 'upcoming', label: 'Upcoming', Cmp: UpcomingTab },
  { id: 'wallets', label: 'Wallets', Cmp: WalletsTab },
];

export default function Plans() {
  const { dispatch, extrasSync } = useApp();
  const [tab, setTab] = useState('budgets');
  const Active = TABS.find((t) => t.id === tab).Cmp;
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6 pb-28">
      <div>
        <h1 className="text-xl font-semibold dark:text-[#F1F5F9] text-gray-900">Plans</h1>
        <button type="button" onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'budgets' })} className="text-sm text-[#3B82F6]">
          Monthly budget &amp; salary settings →
        </button>
        <p className="mt-1 text-xs dark:text-[#9CA3AF] text-gray-500" data-testid="sync-status">
          {extrasSync === 'ok' && 'Synced across your devices'}
          {extrasSync === 'off' && 'Saved on this device only'}
          {extrasSync === 'error' && 'Saved on this device. Sync is not set up on the server yet.'}
        </p>
      </div>
      <div className="flex gap-2 overflow-x-auto" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
              tab === t.id
                ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                : 'dark:bg-[#1A1D28] bg-gray-50 dark:border-[#2D3148] border-gray-300 dark:text-[#F1F5F9] text-gray-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Active />
    </div>
  );
}
