import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeAudioText, parseCards } from '../src/game.js';
import { audioMap, AUDIO_VOICE } from '../src/audioMap.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cyrillic = /[\u0400-\u04FF]/;
const cardFiles = readdirSync(root).filter(file => /\.(csv|txt)$/i.test(file) && file !== 'natulang-image-search-links.csv').sort();

function wavDuration(wav) {
  const sampleRate = wav.readUInt32LE(24);
  let offset = 12;
  while (offset + 8 <= wav.length) {
    const id = wav.toString('ascii', offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    if (id === 'data') return size / 2 / sampleRate;
    offset += 8 + size + (size % 2);
  }
  return 0;
}

function leadingSilence(wav) {
  const sampleRate = wav.readUInt32LE(24);
  let offset = 12;
  let data = null;
  while (offset + 8 <= wav.length) {
    const id = wav.toString('ascii', offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    if (id === 'data') { data = offset + 8; break; }
    offset += 8 + size + (size % 2);
  }
  assert.ok(data, 'Missing WAV data chunk');
  const samples = new Int16Array(wav.buffer, wav.byteOffset + data, Math.floor((wav.length - data) / 2));
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  const threshold = Math.max(80, peak * 0.02);
  const firstVoice = samples.findIndex(sample => Math.abs(sample) >= threshold);
  return firstVoice < 0 ? Infinity : firstVoice / sampleRate;
}

test('every Ukrainian card side in every set has a generated audio clip', () => {
  assert.equal(AUDIO_VOICE, 'Tetiana');
  assert.ok(cardFiles.includes('prepply-cards.txt'));
  for (const file of cardFiles) {
    for (const card of parseCards(readFileSync(path.join(root, file), 'utf8'))) {
      for (const value of [card.term, card.definition]) {
        if (!cyrillic.test(value)) continue;
        const text = normalizeAudioText(value);
        const audioPath = audioMap[text];
        assert.ok(audioPath, `Missing audio mapping for "${text}" in ${file}`);
        const filePath = path.join(root, 'public', audioPath);
        assert.ok(existsSync(filePath), `Missing audio file for "${text}"`);
        const wav = readFileSync(filePath);
        assert.ok(wav.length > 1000, `Empty audio file for "${text}"`);
        assert.ok(leadingSilence(wav) < 0.25, `Long leading silence for "${text}"`);
      }
    }
  }
});

test('multi-clause clips speak every phrase', () => {
  const cases = [
    ['Добре, дякую! А у вас?', 1.5],
    ['Вибачте, я ще тільки вчу українську', 1.3],
    ['Зачекайте хвилинку, я подумаю', 2.0],
  ];
  for (const [text, minimum] of cases) {
    const wav = readFileSync(path.join(root, 'public', audioMap[text]));
    assert.ok(wavDuration(wav) > minimum, `"${text}" is only ${wavDuration(wav).toFixed(2)}s`);
  }
});

test('purely Latin card sides have no generated audio clip', () => {
  for (const file of cardFiles) {
    for (const card of parseCards(readFileSync(path.join(root, file), 'utf8'))) {
      for (const value of [card.term, card.definition]) {
        if (!cyrillic.test(value)) assert.equal(audioMap[normalizeAudioText(value)], undefined);
      }
    }
  }
});
