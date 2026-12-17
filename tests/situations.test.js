import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSituations, selectTopics, makeRound } from '../src/situations.js';

const source = readFileSync(new URL('../situations.tsv', import.meta.url), 'utf8');
const cards = parseSituations(source);
const topics = new Set(cards.map(c => c.category));

test('answers link each tested expression to the intended case and role', () => {
  for (const card of cards) {
    assert.ok(card.links.size > 0, card.sentence);
    for (const [word, {row, column}] of card.links) {
      const { form, alt } = row.cells[column];
      assert.ok([form, alt].some(f => f?.toLowerCase() === word), word);
    }
  }
  const target = (sentence, word) => cards.find(c => c.sentence === sentence).links.get(word);
  assert.equal(target('У неї є брат.', 'неї').column, 1);
  assert.equal(target('Я говорю про неї.', 'неї').column, 3);
  assert.equal(target('Він бачить її.', 'її').map.label, 'Personal');
  assert.equal(target('Я говорю про її брата.', 'її').map.label, 'Possessive');
  assert.equal(target('Це твоє фото.', 'фото').row.id, 'n-фото');
  assert.equal(target('Він бачить твої фото.', 'фото').row.id, 'pi-фото');
  assert.equal(target('Він бачить твої фото.', 'твої').map.nounLabel, 'фото');
  assert.equal(target('На твоїй сестрі куртка.', 'сестрі').column, 5);
  assert.equal(target('Я пишу твоїй сестрі.', 'сестрі').column, 2);
  assert.equal(target('Брате, іди сюди!', 'брате').column, 6);
});

test('all prompts have a Ukrainian cue, a short English gloss and a full answer translation', () => {
  for (const card of cards) {
    assert.doesNotMatch(card.cue, /[a-z]/i);
    assert.match(card.action, /[a-z]/i);
    assert.doesNotMatch(card.action, /[()а-яіїєґ]/i);
    assert.match(card.translation, /^[A-Z].+[.!?]$/);
  }
  assert.equal(cards.find(c => c.cue === 'працюю').action, 'am working');
  assert.equal(cards.find(c => c.cue === 'холодно').action, 'cold');
  assert.equal(cards.find(c => c.sentence === 'Ти розповідаєш мені про нього.').translation,
    'You’re telling me about him.');
});

test('every scene has four different full sentences and one key', () => {
  assert.ok(cards.length >= 100);
  assert.equal(new Set(cards.map(c => [c.left,c.action,c.right,c.bubble].join('|'))).size, cards.length);
  for (const {card, choices, why} of makeRound(cards)) {
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices).size, 4);
    assert.equal(choices.filter(s => s === card.sentence).length, 1);
    const wrong = choices.filter(s => s !== card.sentence);
    assert.ok(card.contrasts.some(group => group.why === why && wrong.every(s => group.alternatives.includes(s))));
    const alternatives = card.contrasts.flatMap(group => group.alternatives);
    for (const sentence of [card.sentence, ...alternatives]) {
      assert.match(sentence, /^[А-ЯІЇЄҐ][^\[\]_]*[.?!]$/u);
    }
    // А тобі? can be correct in one dialogue and wrong in another.
    for (const sentence of alternatives) {
      assert.ok(!cards.some(c => c.sentence === sentence && c.bubble === card.bubble), sentence);
    }
  }
});

test('every grammar note names the case, including both gender and case for твоє фото', () => {
  for (const { why } of cards.flatMap(card => card.contrasts)) {
    assert.match(why, /\b(nominative|accusative|dative|genitive|locative|instrumental|vocative)\b/i);
  }
  const photo = cards.find(c => c.sentence === 'Це твоє фото.');
  assert.match(photo.contrasts[0].why, /твоє is nominative because .*Фото is neuter singular/);
});

test('mixing, filtering, small decks and retries never duplicate a question', () => {
  assert.ok(topics.size >= 8);
  assert.deepEqual(selectTopics(cards, []), cards);
  assert.deepEqual(new Set(makeRound(cards, 10).map(q => q.card.category)), topics);
  const selected = ['Conversations', 'Family cases'];
  const focused = selectTopics(cards, selected);
  assert.deepEqual(makeRound(focused, 2).map(q => q.card.category).sort(), selected);
  assert.deepEqual(new Set(makeRound(focused, 999).map(q => q.card)), new Set(focused));
  assert.equal(makeRound([cards[0]], 10).length, 1);
  assert.deepEqual(makeRound([]), []);
});

test('each conversation drills either the recipient or the topic, never swaps the people', () => {
  const card = cards.find(c => c.left === 'You' && c.action === 'tell' && c.right === 'Me' && c.bubble === 'About him');
  assert.equal(card.sentence, 'Ти розповідаєш мені про нього.');
  assert.equal(card.contrasts.length, 2);
  assert.ok(card.contrasts[0].alternatives.every(s => s.endsWith(' про нього.')));
  assert.match(card.contrasts[0].why, /мені is dative/);
  assert.ok(card.contrasts[1].alternatives.every(s => s.startsWith('Ти розповідаєш мені про ')));
  assert.match(card.contrasts[1].why, /нього is accusative/);
  assert.ok(!card.contrasts.some(c => c.alternatives.includes('Ти розповідаєш йому про мене.')));
});

test('the person, verb and situation stay fixed while the case changes', () => {
  const choicesFor = sentence => new Set(makeRound([cards.find(c => c.sentence === sentence)])[0].choices);
  assert.deepEqual(choicesFor('Їй подобається кава.'), new Set(
    ['Їй', 'Вона', 'Її', 'У неї'].map(form => `${form} подобається кава.`)));
  assert.deepEqual(choicesFor('Я тут через твого брата.'), new Set(
    ['твого брата', 'твій брат', 'твоєму братові', 'твоїм братом'].map(form => `Я тут через ${form}.`)));
  assert.ok(cards.filter(c => c.category === 'Conversations').every(c => c.contrasts.length === 2));
});

test('And you? follows the construction in the speech bubble', () => {
  const replies = cards.filter(c => c.action === 'And you?' && c.right === 'You');
  const have = replies.find(c => c.bubble === 'У мене є брат.');
  const like = replies.find(c => c.bubble === 'Мені подобається кава.');
  assert.equal(have.sentence, 'А в тебе?');
  assert.equal(like.sentence, 'А тобі?');
  assert.ok(have.contrasts[0].alternatives.includes(like.sentence));
  assert.ok(like.contrasts[0].alternatives.includes(have.sentence));
});

test('rejects incomplete or duplicate answer pools', () => {
  const [header, row] = source.split('\n');
  const prefix = `${header}\n${row.slice(0, row.lastIndexOf('\t') + 1)}`;
  assert.throws(() => parseSituations(prefix + 'Я|Мені|Мене'));
  assert.throws(() => parseSituations(prefix + 'Я|Мені|Мене|Я'));
  assert.throws(() => parseSituations(prefix + 'Ти|Тобі|Тебе|Тобою'));
  assert.throws(() => parseSituations(prefix + 'прац|Мені|Мене|Мною'));
  assert.throws(() => parseSituations(prefix.replace('Я працюю.', 'Я працюю. Я працюю.') + 'Я|Мені|Мене|Мною'));
  assert.throws(() => parseSituations(`${header}\n${row.replace('я is nominative', 'extra|я is nominative')}`), /explanation/);
});
