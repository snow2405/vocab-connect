export const LIBRARY_STORAGE = 'vocab-connect-library-v2';
export const LEGACY_STORAGE = 'vocab-connect-set-v1';
export const ALL_SET_ID = 'all';

export function validSet(set) {
  return typeof set?.name === 'string' && Array.isArray(set.cards) && set.cards.length > 0 &&
    set.cards.every(c => typeof c?.term === 'string' && c.term.trim() &&
      typeof c?.definition === 'string' && c.definition.trim());
}

// A virtual set containing every card in the library, without duplicate pairs.
export function combineSets(sets) {
  const seen = new Set();
  const cards = [];
  for (const set of sets) {
    if (set.id === ALL_SET_ID) continue;
    for (const card of set.cards) {
      const key = `${card.term.trim()}\u0000${card.definition.trim()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      cards.push(card);
    }
  }
  return { id: ALL_SET_ID, name: 'all', cards };
}

// The same name + content is the same import, without replacing any other set.
export function addSets(sets, incoming) {
  const result = [...sets];
  let selectedId = sets[0]?.id;
  for (const set of incoming) {
    if (!validSet(set)) throw new Error('Invalid vocabulary set.');
    const existing = result.find(s => s.name.replaceAll('–', '-') === set.name.replaceAll('–', '-') &&
      JSON.stringify(s.cards) === JSON.stringify(set.cards));
    if (existing) selectedId = existing.id;
    else {
      const id = globalThis.crypto.randomUUID();
      result.push({ ...set, id });
      selectedId = id;
    }
  }
  return { sets: result, selectedId };
}

export function loadLibrary(storage, builtins) {
  let sets = [...builtins];
  let selectedId = builtins[0].id;
  try {
    const saved = JSON.parse(storage.getItem(LIBRARY_STORAGE));
    if (Array.isArray(saved?.sets)) {
      // Built-in sets always remain available, even with an older saved library.
      const incoming = saved.sets.filter(s => validSet(s) && typeof s.id === 'string' && !sets.some(b => b.id === s.id));
      const ids = new Set(sets.map(s => s.id));
      for (const set of incoming) {
        if (!ids.has(set.id)) { sets.push(set); ids.add(set.id); }
      }
      if (sets.some(s => s.id === saved.selectedId)) selectedId = saved.selectedId;
    } else {
      const legacy = JSON.parse(storage.getItem(LEGACY_STORAGE));
      if (validSet(legacy)) ({ sets, selectedId } = addSets(sets, [legacy]));
    }
  } catch {}
  return { sets, selectedId };
}
