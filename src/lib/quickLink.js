// Deep link read once per page load, so iOS Shortcuts (Back Tap / Siri / widget)
// can open e.g. /?quick=1&amount=250&category=transport&note=Cab&save=1
let cached;

export function hasQuickLink() {
  return cached !== undefined
    ? cached !== null
    : typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('quick');
}

export function getQuickLink() {
  if (cached !== undefined) return cached;
  if (typeof window === 'undefined') return null;
  const p = new URLSearchParams(window.location.search);
  if (!p.has('quick')) return (cached = null);
  window.history.replaceState({}, '', window.location.pathname);
  return (cached = {
    amount: p.get('amount') || '',
    category: p.get('category') || '',
    subCategory: p.get('subcategory') || '',
    note: p.get('note') || '',
    credit: p.get('credit') === '1',
    save: p.get('save') === '1',
  });
}
