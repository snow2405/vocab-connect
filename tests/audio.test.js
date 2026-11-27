import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCards } from '../src/game.js';
import { audioMap, AUDIO_VOICE } from '../src/audioMap.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cyrillic = /[\u0400-\u04FF]/;

test('every Ukrainian card side has a generated audio clip', () => {
  assert.equal(AUDIO_VOICE, 'Tetiana');
  for (const file of ['natulang-1-10.csv', 'natulang-11-20.csv']) {
    for (const card of parseCards(readFileSync(path.join(root, file), 'utf8'))) {
      for (const value of [card.term, card.definition]) {
        if (!cyrillic.test(value)) continue;
        const audioPath = audioMap[value.trim()];
        assert.ok(audioPath, `Missing audio mapping for "${value}"`);
        assert.ok(existsSync(path.join(root, 'public', audioPath)), `Missing audio file for "${value}"`);
      }
    }
  }
});

test('purely Latin card sides have no generated audio clip', () => {
  for (const file of ['natulang-1-10.csv', 'natulang-11-20.csv']) {
    for (const card of parseCards(readFileSync(path.join(root, file), 'utf8'))) {
      for (const value of [card.term, card.definition]) {
        if (!cyrillic.test(value)) assert.equal(audioMap[value.trim()], undefined);
      }
    }
  }
});
