import { shuffle } from './game.js';
import { grammarTarget } from './grammar.js';

// Resolve only authored links. Identical spellings can have different cases
// or even different roles (бачу її vs про її брата).
function parseLinks(sentence, source, line) {
  const words = sentence.toLowerCase().match(/[\p{L}’ʼ']+/gu);
  const links = new Map();
  for (const ref of source.split(/\s+/)) {
    const [word, caseId, qualifier, extra] = ref.split(':');
    const key = word.toLowerCase();
    const target = grammarTarget(word, caseId, qualifier);
    if (!target || extra !== undefined || !words?.includes(key) || links.has(key)) {
      throw new Error(`situations.tsv line ${line}: invalid or ambiguous grammar link "${ref}".`);
    }
    links.set(key, target);
  }
  return links;
}

// One group = one grammatical contrast. In a conversation we can drill
// either the listener or the topic, but not switch both between choices.
function buildContrast(sentence, group, line) {
  const [target, ...forms] = group.split('|').map(s => s.trim());
  const words = [target, ...forms];
  if (forms.length < 3 || words.some(s => !/^[\p{L}’ʼ' -]+$/u.test(s)) ||
      new Set(words.map(s => s.toLowerCase())).size !== words.length) {
    throw new Error(`situations.tsv line ${line}: expected a target and at least three different forms.`);
  }
  // The permitted form characters above contain no regex operators.
  const pattern = new RegExp(`(?<![\\p{L}’ʼ'-])${target}(?![\\p{L}’ʼ'-])`, 'gu');
  if (sentence.match(pattern)?.length !== 1) {
    throw new Error(`situations.tsv line ${line}: "${target}" must occur exactly once as a complete phrase.`);
  }
  return forms.map(form => sentence.replace(pattern, form));
}

export function parseSituations(text) {
  const [header, ...rows] = text.trim().split(/\r?\n/);
  if (header !== 'category\tleft\taction\tright\tbubble\tcue\tsentence\twhy\ttranslation\tlinks\tforms' || !rows.length) {
    throw new Error('Expected a situations.tsv header and at least one card.');
  }
  return rows.map((row, i) => {
    const fields = row.split('\t').map(s => s.trim());
    const [category, left, action, right, bubble, cue, sentence, why, translation, references, forms] = fields;
    if (fields.length !== 11 || ![category, left, action, right, cue, sentence, why, translation, references, forms].every(Boolean)) {
      throw new Error(`situations.tsv line ${i + 2}: only the bubble can be empty.`);
    }
    const groups = forms.split(';');
    const reasons = why.split('|').map(reason => reason.trim());
    if (reasons.includes('') || (reasons.length !== 1 && reasons.length !== groups.length)) {
      throw new Error(`situations.tsv line ${i + 2}: use one explanation or one per contrast.`);
    }
    const contrasts = groups.map((group, index) => ({
      alternatives: buildContrast(sentence, group, i + 2),
      why: reasons[index] ?? reasons[0],
    }));
    const links = parseLinks(sentence, references, i + 2);
    return { category, left, action, right, bubble, cue, sentence, translation, contrasts, links };
  });
}

export function selectTopics(cards, topics) {
  return topics.length ? cards.filter(card => topics.includes(card.category)) : cards;
}

// Mix topics evenly in short rounds, without repeating a card.
export function makeRound(cards, limit = cards.length) {
  const groups = new Map();
  for (const card of shuffle(cards)) {
    if (!groups.has(card.category)) groups.set(card.category, []);
    groups.get(card.category).push(card);
  }
  const round = [];
  while (round.length < Math.min(cards.length, limit)) {
    for (const group of shuffle([...groups.values()])) {
      if (group.length && round.length < limit) round.push(group.pop());
    }
  }
  return round.map(card => {
    const { alternatives, why } = shuffle(card.contrasts)[0];
    return { card, why, choices: shuffle([card.sentence, ...shuffle(alternatives).slice(0, 3)]) };
  });
}
