const KEY = 'sharkExplore:discoveries:v1';

export function createDiscoveries(storage) {
  let data = { encountered: [], saved: [] };
  try {
    const stored = JSON.parse(storage?.getItem(KEY) || 'null');
    if (stored) {
      for (const field of ['encountered', 'saved']) {
        if (Array.isArray(stored[field])) data[field] = [...new Set(stored[field].filter(id => typeof id === 'string'))];
      }
    }
  } catch { /* Storage may be unavailable. */ }
  const persist = () => { try { storage?.setItem(KEY, JSON.stringify(data)); } catch { /* Keep the in-memory copy. */ } };
  return {
    get encountered() { return new Set(data.encountered); },
    get saved() { return new Set(data.saved); },
    encounter(id) {
      if (data.encountered.includes(id)) return false;
      data.encountered.push(id);
      persist();
      return true;
    },
    save(id) {
      if (!data.saved.includes(id)) { data.saved.push(id); persist(); }
    },
    reset() { data = { encountered: [], saved: [] }; persist(); }
  };
}
