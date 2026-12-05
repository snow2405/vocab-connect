export function normalizeAudioText(text) {
  return String(text ?? '')
    .normalize('NFC')
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .trim();
}

// Piper's Ukrainian phonemizer stops at commas/exclamation marks. Splitting
// first means every clause is actually spoken.
export function splitAudioPhrases(text) {
  return normalizeAudioText(text)
    .split(/[,;:!?…]+/)
    .map(part => part.trim())
    .filter(Boolean);
}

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

export function fixedLayout(width, height, mobile = false) {
  // Account for the same side padding and header/footer space the CSS uses.
  const narrowMobile = mobile && width < 360;
  const gap = mobile ? 8 : 14;
  const sidePadding = mobile ? 16 : Math.min(120, width * 0.06);
  const topSpace = mobile ? 60 : 100;
  const bottomSpace = mobile ? 20 : 48;
  const contentWidth = Math.max(160, Math.min(1500, width) - 2 * sidePadding);
  const contentHeight = Math.max(180, height - topSpace - bottomSpace);
  const mobileTileHeight = narrowMobile ? 84 : 80;

  const columns = mobile
    ? narrowMobile ? 2 : 3
    : Math.max(2, Math.min(4, Math.floor((contentWidth + gap) / (190 + gap))));
  const rows = mobile
    ? Math.max(2, Math.min(8, Math.floor((contentHeight + gap) / (mobileTileHeight + gap))))
    : Math.max(2, Math.min(4, Math.floor((contentHeight + gap) / (110 + gap))));
  const capacity = Math.floor(columns * rows / 2) * 2;
  const tileHeight = mobile
    ? Math.max(narrowMobile ? 78 : 80, Math.min(112, (contentHeight - (rows - 1) * gap) / rows))
    : Math.max(110, Math.min(160, (contentHeight - (rows - 1) * gap) / rows));
  return { columns, rows, capacity, gap, tileHeight };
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
  return {
    ...game,
    tiles: [...tiles, ...Array(Math.max(0, capacity - tiles.length)).fill(null)],
    queue: pairs,
    // Preserve the refill counter when resizing so a batch isn't lost.
    pending: (game.pending || 0) % (game.refillBatch || REFILL_BATCH),
  };
}

export const REFILL_BATCH = 3;

export function createRound(cards, count, fixed = false, capacity = 2, batch = REFILL_BATCH, pageRefill = false) {
  const game = {
    tiles: makeBoard(cards, count), matched: [], completed: 0, total: Math.min(count, cards.length),
    fixed, queue: [], pending: 0, refillBatch: batch, pageRefill,
  };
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

export function completeMatch(game, ids, capacity = game.tiles.length, batch = REFILL_BATCH) {
  if (!game.fixed) return { ...game, completed: game.completed + 1, matched: [...game.matched, ...ids] };
  const [a, b] = ids.map(id => game.tiles.find(t => t?.id === id));
  // Re-pair leftovers when two indistinguishable words were interchanged.
  const tiles = game.tiles.map(tile => {
    if (!tile) return null;
    if (ids.includes(tile.id)) return null;
    return tile.pair === b.pair && a.pair !== b.pair ? { ...tile, pair: a.pair } : tile;
  });
  let queue = [...game.queue];
  const pending = (game.pending || 0) + 1;
  const empty = tiles.reduce((n, tile) => n + (tile ? 0 : 1), 0);
  const effectiveBatch = game.pageRefill
    ? Math.max(1, Math.floor(tiles.length / 2))
    : batch || game.refillBatch || REFILL_BATCH;
  // "Fill in pages" waits for an empty board. Otherwise batch-refill every few
  // pairs, but still use leftover cards near the end so the board never gets stuck.
  const lowQueue = !game.pageRefill && queue.length <= effectiveBatch;
  const emptyPage = game.pageRefill && empty === tiles.length && queue.length > 0;
  if (pending >= effectiveBatch || lowQueue || emptyPage) {
    const refillCount = Math.min(empty / 2, queue.length, effectiveBatch);
    const fresh = shuffle(queue.splice(0, refillCount).flat());
    let index = 0;
    for (let i = 0; i < tiles.length && index < fresh.length; i++) if (!tiles[i]) tiles[i] = fresh[index++];
    return { ...game, tiles, queue, pending: 0, completed: game.completed + 1 };
  }
  return { ...game, tiles, queue, pending, completed: game.completed + 1 };
}
