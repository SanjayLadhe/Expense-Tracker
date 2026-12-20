import { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, Fingerprint } from 'lucide-react';
import { getLockConfig, unlock, LOCK_AFTER_MS } from '../lib/appLock.js';

// Wraps the signed-in app. Locks on load and after the tab has been hidden for 30s.
export default function AppLock({ children }) {
  const [locked, setLocked] = useState(() => !!getLockConfig());
  const [error, setError] = useState('');
  const hiddenAt = useRef(null);

  const tryUnlock = useCallback(async () => {
    try {
      if (await unlock()) {
        setError('');
        setLocked(false);
      }
    } catch {
      setError('Could not verify. Try again.');
    }
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        hiddenAt.current = Date.now();
      } else if (hiddenAt.current && getLockConfig() && Date.now() - hiddenAt.current > LOCK_AFTER_MS) {
        setLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!locked) return undefined;
    let alive = true;
    unlock()
      .then((ok) => alive && ok && setLocked(false))
      .catch(() => alive && setError('Could not verify. Try again.'));
    return () => {
      alive = false;
    };
  }, [locked]);

  if (!locked) return children;
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 p-6 text-center dark:bg-[#0F1117] bg-[#F8FAFC]" role="dialog" aria-label="App locked">
      <Lock className="size-10 text-[#3B82F6]" aria-hidden />
      <h1 className="text-xl font-semibold dark:text-[#F1F5F9] text-gray-900">Locked</h1>
      <p className="text-sm dark:text-[#9CA3AF] text-gray-500">Verify it&apos;s you to open your expenses.</p>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button type="button" onClick={tryUnlock} className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-3 font-semibold text-white">
        <Fingerprint className="size-5" aria-hidden /> Unlock
      </button>
    </div>
  );
}
