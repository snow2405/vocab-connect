export function parseCards(text) {
  const source = text.replace(/^\uFEFF/, '').trim();
  if (!source) throw new Error('Add some vocabulary first.');
  // Detect the delimiter outside quoted fields.
  let quoted = false, delimiter = ';';
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '"') {
      if (quoted && source[i + 1] === '"') i++;
      else quoted = !quoted;
    } else if (!quoted && (source[i] === ';' || source[i] === '\t')) {
      delimiter = source[i]; break;
    } else if (!quoted && source[i] === '\n') break;
  }
  const rows = [];
  let row = [], field = '';
  quoted = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '"') {
      if (quoted && source[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (c === delimiter && !quoted) {
      row.push(field); field = '';
    } else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && source[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (quoted) throw new Error('A quoted field is missing its closing quote.');
  row.push(field); rows.push(row);
  const result = [];
  for (const [i, values] of rows.entries()) {
    if (values.every(v => !v.trim())) continue;
    if (values.length !== 2 || values.some(v => !v.trim()))
      throw new Error(`Row ${i + 1}: use two non-empty fields, separated by a semicolon or tab.`);
    if (!result.length && /^(term|word)$/i.test(values[0].trim()) && /^(definition|translation)$/i.test(values[1].trim())) continue;
    result.push({ term: values[0].trim(), definition: values[1].trim() });
  }
  if (!result.length) throw new Error('No vocabulary pairs found.');
  return result;
}

export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function makeBoard(cards, count) {
  const pairs = shuffle(cards.map((card, id) => ({ ...card, id }))).slice(0, count);
  return shuffle(pairs.flatMap(card => [
    { id: `${card.id}-term`, pair: card.id, side: 'term', text: card.term },
    { id: `${card.id}-definition`, pair: card.id, side: 'definition', text: card.definition },
  ]));
}

// Identical wording is interchangeable: don't penalize an ambiguous duplicate.
export function matches(a, b, cards) {
  if (a.side === b.side) return false;
  const term = a.side === 'term' ? a.text : b.text;
  const definition = a.side === 'definition' ? a.text : b.text;
  return cards.some(card => card.term === term && card.definition === definition);
}

export function fixedLayout(width, height) {
  const columns = Math.max(2, Math.min(6, Math.floor(width / 180)));
  const rows = Math.max(1, Math.floor(height / 125));
  return { columns, rows, capacity: Math.floor(columns * rows / 2) * 2 };
}

export function resizeFixedRound(game, capacity) {
  const groups = new Map();
  for (const tile of [...game.tiles.filter(Boolean), ...game.queue.flat()]) {
    if (!groups.has(tile.pair)) groups.set(tile.pair, []);
    groups.get(tile.pair).push(tile);
  }
  const pairs = [...groups.values()];
  const visible = pairs.splice(0, Math.max(1, Math.floor(capacity / 2)));
  const tiles = shuffle(visible.flat());
  return { ...game, tiles: [...tiles, ...Array(Math.max(0, capacity - tiles.length)).fill(null)], queue: pairs };
}

export function createRound(cards, count, fixed = false, capacity = 2) {
  const game = { tiles: makeBoard(cards, count), matched: [], completed: 0, total: Math.min(count, cards.length), fixed, queue: [] };
  return fixed ? resizeFixedRound(game, capacity) : game;
}

// Allow ambiguous identical words to match interchangeably, but only if
// the two leftover cards will also form a valid pair.
export function fixedMatches(a, b, tiles) {
  if (a.side === b.side) return false;
  if (a.pair === b.pair) return true;
  const aOther = tiles.find(t => t && t.pair === a.pair && t.id !== a.id);
  const bOther = tiles.find(t => t && t.pair === b.pair && t.id !== b.id);
  return !!aOther && !!bOther && (a.text === bOther.text || b.text === aOther.text);
}

export function completeMatch(game, ids) {
  if (!game.fixed) return { ...game, completed: game.completed + 1, matched: [...game.matched, ...ids] };
  const [a, b] = ids.map(id => game.tiles.find(t => t?.id === id));
  const queue = [...game.queue];
  const fresh = shuffle(queue.shift() || []);
  const tiles = game.tiles.map(tile => {
    if (!tile) return null;
    if (ids.includes(tile.id)) return fresh.shift() || null;
    // Re-pair leftovers when two indistinguishable words were interchanged.
    return tile.pair === b.pair && a.pair !== b.pair ? { ...tile, pair: a.pair } : tile;
  });
  return { ...game, tiles, queue, completed: game.completed + 1 };
}
