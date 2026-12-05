import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addSets, ALL_SET_ID, combineSets, loadLibrary, LIBRARY_STORAGE, LEGACY_STORAGE } from '../src/library.js';
import { parseCards } from '../src/game.js';

const builtins = [
  { id: 'one', name: 'natulang 1–10', cards: parseCards(readFileSync(new URL('../natulang-1-10.csv', import.meta.url), 'utf8')) },
  { id: 'two', name: 'natulang 11–20', cards: parseCards(readFileSync(new URL('../natulang-11-20.csv', import.meta.url), 'utf8')) },
];
const storage = values => ({ getItem: key => values[key] || null });
test('both downloaded sets are complete and available by default', () => {
  const library = loadLibrary(storage({}), builtins);
  assert.deepEqual(library.sets.map(s => s.cards.length), [111, 84]);
  assert.equal(library.selectedId, 'one');
  assert.equal(builtins[0].cards.at(-1).term, 'I learn Ukrainian every day');
});
test('all set combines every set and drops exact duplicate pairs', () => {
  const extra = { id: 'three', name: 'Extra', cards: [{ term: 'one', definition: 'один' }, { term: 'new', definition: 'новий' }] };
  const all = combineSets([...builtins, extra]);
  assert.equal(all.id, ALL_SET_ID);
  assert.equal(all.name, 'all');
  assert.equal(all.cards.length, builtins[0].cards.length + builtins[1].cards.length + 2);
  assert.equal(all.cards.filter(c => c.term === 'one').length, 1);
  assert.equal(combineSets([all, ...builtins]).cards.length, builtins[0].cards.length + builtins[1].cards.length);
});

test('migrates a previous import without losing either built-in', () => {
  const legacy = { name: 'Custom words', cards: [{ term: 'one', definition: 'один' }] };
  const library = loadLibrary(storage({ [LEGACY_STORAGE]: JSON.stringify(legacy) }), builtins);
  assert.equal(library.sets.length, 3);
  assert.equal(library.sets.at(-1).name, legacy.name);
  assert.equal(library.selectedId, library.sets.at(-1).id);
});
test('bulk import appends sets, preserves old sets, and avoids duplicate imports', () => {
  const incoming = [
    { name: 'A', cards: [{ term: 'a', definition: 'а' }] },
    { name: 'B', cards: [{ term: 'b', definition: 'б' }] },
  ];
  const library = addSets(builtins, incoming);
  assert.equal(library.sets.length, 4);
  assert.equal(library.selectedId, library.sets.at(-1).id);
  assert.equal(addSets(library.sets, incoming).sets.length, 4);
  assert.equal(builtins.length, 2);
});
test('restores selection and ignores malformed saved sets', () => {
  const saved = { selectedId: 'two', sets: [...builtins, { id: 'bad', name: 'Bad', cards: [] }] };
  const library = loadLibrary(storage({ [LIBRARY_STORAGE]: JSON.stringify(saved) }), builtins);
  assert.equal(library.sets.length, 2);
  assert.equal(library.selectedId, 'two');
  assert.equal(loadLibrary(storage({ [LIBRARY_STORAGE]: '{bad' }), builtins).sets.length, 2);
});
