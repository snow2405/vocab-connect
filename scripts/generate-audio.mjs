import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { PiperNativeTTS } from 'pipertts';
import { normalizeAudioText, parseCards, splitAudioPhrases } from '../src/game.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = path.join(root, 'public', 'audio');
const sources = readdirSync(root)
  .filter(file => /\.(csv|txt)$/i.test(file) && file !== 'natulang-image-search-links.csv')
  .sort();
const voice = 'uk_UA-tetiana-high';
// Bump this whenever voice settings change so filenames and browser caches change too.
const audioVersion = 'tetiana-v3-clauses';
const force = process.env.FORCE_AUDIO === '1';
// Slightly slower than the model default: clearer for vocabulary learning.
const synthesis = { outputFormat: 'wav', lengthScale: 1.12 };
const cyrillic = /[\u0400-\u04FF]/;

if (!sources.length) throw new Error('No .csv or .txt vocabulary files found in the project root.');

// Piper sometimes adds long leading/trailing silence to short clips. Trim it
// so every card starts speaking promptly when clicked.
function trimWavSilence(input, leadPadMs = 10, tailPadMs = 80) {
  if (input.toString('ascii', 0, 4) !== 'RIFF' || input.toString('ascii', 8, 12) !== 'WAVE') return input;
  let offset = 12;
  let fmt = null;
  let data = null;
  while (offset + 8 <= input.length) {
    const id = input.toString('ascii', offset, offset + 4);
    const size = input.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (id === 'fmt ' && size >= 16) fmt = { start, channels: input.readUInt16LE(start + 2), sampleRate: input.readUInt32LE(start + 4), bits: input.readUInt16LE(start + 14) };
    if (id === 'data') { data = { start, size }; break; }
    offset = start + size + (size % 2);
  }
  if (!fmt || !data || fmt.channels !== 1 || fmt.bits !== 16 || !fmt.sampleRate) return input;

  const samples = new Int16Array(input.buffer, input.byteOffset + data.start, Math.floor(data.size / 2));
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  if (!peak) return input;
  const threshold = Math.max(80, peak * 0.02);
  let first = -1;
  let last = -1;
  for (let i = 0; i < samples.length; i++) {
    if (Math.abs(samples[i]) < threshold) continue;
    if (first < 0) first = i;
    last = i;
  }
  if (first < 0) return input;

  const leadPad = Math.round(fmt.sampleRate * leadPadMs / 1000);
  const tailPad = Math.round(fmt.sampleRate * tailPadMs / 1000);
  const start = Math.max(0, first - leadPad);
  const end = Math.min(samples.length, last + tailPad + 1);
  const pcmLength = (end - start) * 2;
  const output = Buffer.alloc(44 + pcmLength);
  output.write('RIFF', 0);
  output.writeUInt32LE(36 + pcmLength, 4);
  output.write('WAVE', 8);
  output.write('fmt ', 12);
  output.writeUInt32LE(16, 16);
  output.writeUInt16LE(1, 20);
  output.writeUInt16LE(fmt.channels, 22);
  output.writeUInt32LE(fmt.sampleRate, 24);
  output.writeUInt32LE(fmt.sampleRate * fmt.channels * fmt.bits / 8, 28);
  output.writeUInt16LE(fmt.channels * fmt.bits / 8, 32);
  output.writeUInt16LE(fmt.bits, 34);
  output.write('data', 36);
  output.writeUInt32LE(pcmLength, 40);
  Buffer.from(samples.buffer, samples.byteOffset + start * 2, pcmLength).copy(output, 44);
  return output;
}

function readWavPcm(wav) {
  let offset = 12;
  let sampleRate = 22050;
  while (offset + 8 <= wav.length) {
    const id = wav.toString('ascii', offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    if (id === 'fmt ') sampleRate = wav.readUInt32LE(offset + 12);
    if (id === 'data') return { sampleRate, pcm: wav.subarray(offset + 8, offset + 8 + size) };
    offset += 8 + size + (size % 2);
  }
  throw new Error('Invalid WAV data');
}

function concatWavs(wavs, gapMs = 110) {
  const parts = wavs.map(readWavPcm);
  const sampleRate = parts[0].sampleRate;
  const gap = Buffer.alloc(Math.round(sampleRate * gapMs / 1000) * 2);
  const chunks = [];
  parts.forEach((part, index) => {
    if (index > 0) chunks.push(gap);
    chunks.push(part.pcm);
  });
  const pcm = Buffer.concat(chunks);
  const output = Buffer.alloc(44 + pcm.length);
  output.write('RIFF', 0);
  output.writeUInt32LE(36 + pcm.length, 4);
  output.write('WAVE', 8);
  output.write('fmt ', 12);
  output.writeUInt32LE(16, 16);
  output.writeUInt16LE(1, 20);
  output.writeUInt16LE(1, 22);
  output.writeUInt32LE(sampleRate, 24);
  output.writeUInt32LE(sampleRate * 2, 28);
  output.writeUInt16LE(2, 32);
  output.writeUInt16LE(16, 34);
  output.write('data', 36);
  output.writeUInt32LE(pcm.length, 40);
  pcm.copy(output, 44);
  return output;
}

mkdirSync(audioDir, { recursive: true });

const texts = new Set();
for (const file of sources) {
  for (const card of parseCards(readFileSync(path.join(root, file), 'utf8'))) {
    for (const value of [card.term, card.definition]) {
      const text = normalizeAudioText(value);
      if (text && cyrillic.test(text)) texts.add(text);
    }
  }
}

const sorted = [...texts].sort((a, b) => a.localeCompare(b, 'uk'));
const manifest = {};
let generated = 0;
let reused = 0;

const tts = await PiperNativeTTS.load({ model: voice, modelsDir: path.join(root, 'models') });

for (const [index, text] of sorted.entries()) {
  const hash = createHash('sha256').update(`${audioVersion}|${text}`).digest('hex').slice(0, 20);
  const file = `${hash}.wav`;
  manifest[text] = `/audio/${file}`;
  if (!force && existsSync(path.join(audioDir, file))) {
    reused++;
    continue;
  }
  const phrases = splitAudioPhrases(text);
  const clips = [];
  for (const phrase of phrases) {
    const { audio } = await tts.synthesize(phrase, synthesis);
    if (!audio || audio.length < 1000) throw new Error(`Empty audio generated for "${phrase}".`);
    clips.push(trimWavSilence(audio));
  }
  writeFileSync(path.join(audioDir, file), concatWavs(clips));
  generated++;
  if ((index + 1) % 25 === 0) console.log(`${index + 1}/${sorted.length} generated`);
}

const manifestFile = `// Generated by scripts/generate-audio.mjs with Piper voice "${voice}".\n` +
  `export const AUDIO_VOICE = ${JSON.stringify('Tetiana')};\n` +
  `export const audioMap = ${JSON.stringify(manifest, null, 2)};\n`;
writeFileSync(path.join(root, 'src', 'audioMap.js'), manifestFile);

const currentFiles = new Set(Object.values(manifest).map(src => path.basename(src)));
let removed = 0;
for (const file of readdirSync(audioDir)) {
  if (!file.endsWith('.wav') || currentFiles.has(file)) continue;
  unlinkSync(path.join(audioDir, file));
  removed++;
}

console.log(`Done: ${sorted.length} Ukrainian clips, ${generated} generated, ${reused} reused, ${removed} stale removed.`);
