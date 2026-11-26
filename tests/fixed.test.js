import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, resizeFixedRound, completeMatch, fixedMatches, fixedLayout } from '../src/game.js';

const cards = Array.from({ length: 50 }, (_, i) => ({ term: `term${i}`, definition: `definition${i}` }));
function check(game) {
  const visible = game.tiles.filter(Boolean);
  for (const tile of visible) assert.equal(visible.filter(t => t.pair === tile.pair).length, 2);
  assert.equal(visible.length + game.queue.flat().length, (game.total - game.completed) * 2);
}
test('fixed round refills only with full visible pairs until the selected set is exhausted', () => {
  let game = createRound(cards, 50, true, 12);
  check(game);
  for (let i = 0; i < 50; i++) {
    const first = game.tiles.find(Boolean);
    const pair = game.tiles.filter(t => t?.pair === first.pair);
    assert.equal(fixedMatches(pair[0], pair[1], game.tiles), true);
    game = completeMatch(game, pair.map(t => t.id));
    assert.equal(game.tiles.length, 12);
    assert.equal(game.completed, i + 1);
    check(game);
  }
  assert.equal(game.tiles.filter(Boolean).length, 0);
});
test('resizing preserves progress and every remaining pair', () => {
  let game = createRound(cards, 50, true, 20);
  const first = game.tiles[0];
  game = completeMatch(game, game.tiles.filter(t => t.pair === first.pair).map(t => t.id));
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
test('layout reserves an even screen-sized capacity', () => {
  for (const [w, h] of [[320, 500], [1000, 700], [1400, 900], [700, 250]]) {
    const layout = fixedLayout(w, h);
    assert.equal(layout.capacity % 2, 0);
    assert.ok(layout.capacity <= layout.columns * layout.rows);
  }
});
test('ambiguous duplicate words leave a valid visible pair', () => {
  let game = createRound([{ term: 'same', definition: 'a' }, { term: 'same', definition: 'b' }], 2, true, 4);
  const a = game.tiles.find(t => t.side === 'term');
  const b = game.tiles.find(t => t.side === 'definition' && t.pair !== a.pair);
  assert.equal(fixedMatches(a, b, game.tiles), true);
  game = completeMatch(game, [a.id, b.id]);
  check(game);
  const remaining = game.tiles.filter(Boolean);
  assert.equal(fixedMatches(...remaining, game.tiles), true);
});
