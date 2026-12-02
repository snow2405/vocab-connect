import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCards, makeBoard, matches, normalizeAudioText, splitAudioPhrases } from '../src/game.js';

test('imports semicolon CSV, optional headers, BOM, and Ukrainian', () => {
  assert.deepEqual(parseCards('\uFEFFTERM;DEFINITION\r\nsure;авжеж\r\nwater;вода'), [
    { term: 'sure', definition: 'авжеж' }, { term: 'water', definition: 'вода' },
  ]);
});
test('imports tabs and handles quoted delimiters, newlines, and escaped quotes', () => {
  assert.deepEqual(parseCards('term\tdefinition\nhello\tпривіт'), [{ term: 'hello', definition: 'привіт' }]);
  assert.deepEqual(parseCards('"a;b";"say ""hello""\nnext"'), [{ term: 'a;b', definition: 'say "hello"\nnext' }]);
});
test('normalizes Ukrainian text for audio lookup', () => {
  assert.equal(normalizeAudioText('  Вітаю  '), 'Вітаю');
  assert.equal(normalizeAudioText("сім’я"), "сім'я");
  assert.equal(normalizeAudioText('сім\x27я'), "сім'я");
});

test('splits comma-separated phrases so every clause is synthesized', () => {
  assert.deepEqual(splitAudioPhrases('Добре, дякую! А у вас?'), ['Добре', 'дякую', 'А у вас']);
  assert.deepEqual(splitAudioPhrases('Зачекайте хвилинку, я подумаю'), ['Зачекайте хвилинку', 'я подумаю']);
  assert.deepEqual(splitAudioPhrases('Вітаю'), ['Вітаю']);
});

test('rejects empty and malformed inputs', () => {
  for (const text of ['', 'word;', 'one;two;three', '"unclosed;value', 'TERM;DEFINITION']) assert.throws(() => parseCards(text));
});
test('board always contains both sides of each selected pair', () => {
  const cards = Array.from({ length: 84 }, (_, i) => ({ term: `a${i}`, definition: `b${i}` }));
  for (const count of [6, 20, 50, 84, 100]) {
    const board = makeBoard(cards, count);
    assert.equal(board.length, Math.min(count, 84) * 2);
    assert.equal(new Set(board.map(t => t.id)).size, board.length);
    for (const tile of board) assert.equal(board.filter(t => t.pair === tile.pair).length, 2);
  }
});
test('only valid opposite-side translations match; duplicates are interchangeable', () => {
  const cards = [{ term: 'sure', definition: 'авжеж' }, { term: 'sure', definition: 'звісно' }];
  assert.equal(matches({ side: 'term', text: 'sure' }, { side: 'definition', text: 'звісно' }, cards), true);
  assert.equal(matches({ side: 'term', text: 'sure' }, { side: 'term', text: 'sure' }, cards), false);
  assert.equal(matches({ side: 'term', text: 'sure' }, { side: 'definition', text: 'вода' }, cards), false);
});
