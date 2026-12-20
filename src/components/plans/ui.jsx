import { MUTED } from './styles.js';

export function Field({ label, children }) {
  return (
    <label className="block">
      <span className={`mb-1 block text-xs font-medium ${MUTED}`}>{label}</span>
      {children}
    </label>
  );
}

export function Bar({ pct, over }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full dark:bg-[#1A1D28] bg-gray-200">
      <div
        className={`h-full rounded-full ${over ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-[#3B82F6]'}`}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
    </div>
  );
}

