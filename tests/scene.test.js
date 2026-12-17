import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { runnerImport } from 'vite';
import { parseSituations } from '../src/situations.js';

const { module: { Scene } } = await runnerImport('./src/Scene.jsx');
const cards = parseSituations(readFileSync(new URL('../situations.tsv', import.meta.url), 'utf8'));
const scenes = new Map(cards.map(card => [
  card.sentence, renderToStaticMarkup(createElement(Scene, { card })),
]));

test('the drawing distinguishes one photo from multiple photos and apples', () => {
  const single = scenes.get('Це твоє фото.');
  const plural = scenes.get('Він бачить твої фото.');
  assert.equal(single.match(/class="scene-photo"/g).length, 1);
  assert.equal(plural.match(/class="scene-photo"/g).length, 2);
  assert.match(single, />ТИ</);
  assert.doesNotMatch(single, /scene-owner/);
  assert.match(plural, />ВІН<.*scene-owner.*>ТИ</);
  assert.equal(scenes.get('Мені подобаються яблука.').match(/class="scene-apple"/g).length, 3);
});

test('owner tags identify the possessor on either side without giving away the case', () => {
  const names = { My:'Я', Your:'ТИ', His:'ВІН', Her:'ВОНА', Our:'МИ', Their:'ВОНИ', 'Olena’s':'ОЛЕНА' };
  for (const { left, right, sentence } of cards) {
    const expected = [left, right].filter(label => label.includes(' '))
      .map(label => names[label.split(' ')[0]]).filter(Boolean);
    const tags = [...scenes.get(sentence).matchAll(/class="scene-owner".*?<span lang="uk">([^<]+)</g)];
    assert.deepEqual(tags.map(tag => tag[1]), expected, sentence);
  }
});
