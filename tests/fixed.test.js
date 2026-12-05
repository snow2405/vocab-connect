import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, resizeFixedRound, completeMatch, fixedMatches, fixedLayout, REFILL_BATCH } from '../src/game.js';

const cards = Array.from({ length: 50 }, (_, i) => ({ term: `term${i}`, definition: `definition${i}` }));
function check(game) {
  const visible = game.tiles.filter(Boolean);
  for (const tile of visible) assert.equal(visible.filter(t => t.pair === tile.pair).length, 2);
  assert.equal(visible.length + game.queue.flat().length, (game.total - game.completed) * 2);
  const batch = game.pageRefill ? Math.floor(game.tiles.length / 2) : (game.refillBatch || REFILL_BATCH);
  assert.ok(game.pending < batch);
}
test('fixed round keeps every remaining pair valid until the set is exhausted', () => {
  let game = createRound(cards, 50, true, 20, REFILL_BATCH);
  check(game);
  while (game.tiles.some(Boolean)) {
    const first = game.tiles.find(Boolean);
    const pair = game.tiles.filter(t => t?.pair === first.pair);
    assert.equal(pair.length, 2);
    assert.equal(fixedMatches(pair[0], pair[1], game.tiles), true);
    game = completeMatch(game, pair.map(t => t.id), 20, REFILL_BATCH);
    assert.equal(game.tiles.length, 20);
    check(game);
  }
  assert.equal(game.completed, 50);
});

test('fixed round refills only after three pairs', () => {
  let game = createRound(cards.slice(0, 30), 30, true, 20, REFILL_BATCH);
  const counts = [];
  for (let i = 0; i < 6; i++) {
    const first = game.tiles.find(Boolean);
    const pair = game.tiles.filter(t => t?.pair === first.pair);
    game = completeMatch(game, pair.map(t => t.id), 20, REFILL_BATCH);
    counts.push(game.tiles.filter(t => !t).length);
  }
  assert.deepEqual(counts, [2, 4, 0, 2, 4, 0]);
  check(game);
});
test('fill-in-pages refills only after the board is empty', () => {
  let game = createRound(cards, 30, true, 8, REFILL_BATCH, true);
  assert.equal(game.pageRefill, true);
  const empties = [];
  for (let i = 0; i < 4; i++) {
    const first = game.tiles.find(Boolean);
    game = completeMatch(game, game.tiles.filter(t => t?.pair === first.pair).map(t => t.id), 8);
    empties.push(game.tiles.filter(t => !t).length);
    check(game);
  }
  assert.deepEqual(empties, [2, 4, 6, 0]);
  assert.ok(game.tiles.every(Boolean));
  assert.equal(game.pending, 0);
});

test('resizing preserves progress and every remaining pair', () => {
  let game = createRound(cards, 50, true, 20);
  const first = game.tiles[0];
  game = completeMatch(game, game.tiles.filter(t => t.pair === first.pair).map(t => t.id), 20);
  for (const capacity of [4, 30, 8, 2, 24]) {
    game = resizeFixedRound(game, capacity);
    assert.equal(game.tiles.length, capacity);
    assert.equal(game.completed, 1);
    check(game);
  }
});
test('small sets fit in a larger board without duplicate vocabulary', () => {
  const game = createRound(cards, 6, true, 20);
  assert.equal(game.tiles.filter(Boolean).length, 12);
  assert.equal(game.queue.length, 0);
  check(game);
});
test('small boards use the same three-pair refill batch', () => {
  let game = createRound(cards, 20, true, 8);
  assert.equal(game.refillBatch, REFILL_BATCH);
  const empties = [];
  for (let i = 0; i < 3; i++) {
    const first = game.tiles.find(Boolean);
    game = completeMatch(game, game.tiles.filter(t => t?.pair === first.pair).map(t => t.id), 8);
    empties.push(game.tiles.filter(t => !t).length);
  }
  assert.deepEqual(empties, [2, 4, 0]);
  assert.equal(game.pending, 0);
  check(game);
});
test('layout reserves an even screen-sized capacity', () => {
  for (const [w, h] of [[320, 500], [1000, 700], [1400, 900], [700, 250]]) {
    const layout = fixedLayout(w, h);
    assert.equal(layout.capacity % 2, 0);
    assert.ok(layout.capacity <= layout.columns * layout.rows);
    assert.ok(layout.capacity <= 16);
  }
  assert.equal(fixedLayout(1200, 800).capacity, 16);
  assert.equal(fixedLayout(1000, 700).capacity, 16);
  const short = fixedLayout(1000, 520);
  assert.ok(short.capacity < 16);
  assert.ok(short.tileHeight < fixedLayout(1000, 900).tileHeight);
  const narrow = fixedLayout(760, 800);
  assert.ok(narrow.columns < 4);
  const mobile = fixedLayout(390, 844, true);
  assert.equal(mobile.columns, 3);
  assert.ok(mobile.capacity >= 20);
  assert.ok(mobile.tileHeight >= 80 && mobile.tileHeight <= 112);
  const smallPhone = fixedLayout(320, 568, true);
  assert.equal(smallPhone.columns, 2);
  assert.ok(smallPhone.capacity >= 10);
});
test('ambiguous duplicate words leave a valid visible pair', () => {
  let game = createRound([{ term: 'same', definition: 'a' }, { term: 'same', definition: 'b' }], 2, true, 4);
  const a = game.tiles.find(t => t.side === 'term');
  const b = game.tiles.find(t => t.side === 'definition' && t.pair !== a.pair);
  assert.equal(fixedMatches(a, b, game.tiles), true);
  game = completeMatch(game, [a.id, b.id], 4);
  check(game);
  const remaining = game.tiles.filter(Boolean);
  assert.equal(fixedMatches(...remaining, game.tiles), true);
});
