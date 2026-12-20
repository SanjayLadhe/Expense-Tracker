export const CARD =
  'dark:bg-[#222536] bg-white dark:border-[#2D3148] border-gray-200 rounded-2xl border p-4';
export const INPUT =
  'w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2 focus:ring-[#3B82F6] dark:bg-[#1A1D28] bg-gray-50 dark:border-[#2D3148] border-gray-300 dark:text-[#F1F5F9] text-gray-900';
export const BTN =
  'rounded-xl bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2563EB]';
export const BTN_GHOST =
  'rounded-xl border px-4 py-2.5 text-sm font-medium dark:border-[#2D3148] border-gray-300 dark:text-[#F1F5F9] text-gray-800';
export const MUTED = 'dark:text-[#9CA3AF] text-gray-500';
export const TEXT = 'dark:text-[#F1F5F9] text-gray-900';

export const money = (n, sym = '₹') =>
  `${n < 0 ? '−' : ''}${sym}${Math.abs(Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
