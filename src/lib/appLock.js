// Device-local screen lock backed by WebAuthn (Face ID / Touch ID / fingerprint / PIN).
// This is a privacy gate for the UI on this device. It is not encryption: the data
// itself stays in the browser's storage.
const KEY = 'expense_tracker_lock';
export const LOCK_AFTER_MS = 30_000;

const b64 = {
  enc: (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
};

export const lockSupported = () =>
  typeof window !== 'undefined' && window.isSecureContext && !!window.PublicKeyCredential && !!navigator.credentials;

export function getLockConfig() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? null;
  } catch {
    return null;
  }
}

export async function enableLock() {
  const cred = await navigator.credentials.create({
    publicKey: {
      rp: { name: 'ExpenseTracker' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'device-lock', displayName: 'Device lock' },
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
      timeout: 60000,
    },
  });
  if (!cred) throw new Error('cancelled');
  localStorage.setItem(KEY, JSON.stringify({ credentialId: b64.enc(cred.rawId) }));
}

export function disableLock() {
  localStorage.removeItem(KEY);
}

// Only one WebAuthn request may be pending at a time, so share it between callers.
let pending = null;
export function unlock() {
  if (!pending) pending = doUnlock().finally(() => { pending = null; });
  return pending;
}

async function doUnlock() {
  const cfg = getLockConfig();
  if (!cfg) return true;
  const res = await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: 'public-key', id: b64.dec(cfg.credentialId) }],
      userVerification: 'required',
      timeout: 60000,
    },
  });
  return !!res;
}
