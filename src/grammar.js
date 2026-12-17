// Column order is shared by every map. IDs stay independent of display labels.
export const cases = [
  { id: 'nom', en: 'Nominative', uk: 'Називний', question: 'хто? що?', rule: 'The subject of a verb, or the name of the person or thing you’re identifying.' },
  { id: 'gen', en: 'Genitive', uk: 'Родовий', question: 'кого? чого?', rule: 'Use it for absence, ownership and after prepositions like без, до, від and для.' },
  { id: 'dat', en: 'Dative', uk: 'Давальний', question: 'кому? чому?', rule: 'The recipient, or the person experiencing something. Допомагати and подобатися both take a dative.' },
  { id: 'acc', en: 'Accusative', uk: 'Знахідний', question: 'кого? що?', rule: 'The direct object of бачити, or the topic after про. Both uses are accusative.' },
  { id: 'ins', en: 'Instrumental', uk: 'Орудний', question: 'ким? чим?', rule: 'Use it for the means of an action, after пишатися, or with з when it means “with”.' },
  { id: 'loc', en: 'Locative', uk: 'Місцевий', question: 'на кому? на чому?', rule: 'Only used after a preposition. Here на describes where something is, not where it’s going.' },
  { id: 'voc', en: 'Vocative', uk: 'Кличний', question: 'звертання', rule: 'Use it to address someone directly, not to talk about them.' },
];

// The second form in genitive / accusative is the one after a preposition.
// In the locative, both alternatives are valid after a preposition.
const personal = [
  ['i', 'I', 'я', 'мене', 'мені', 'мене', 'мною', 'мені'],
  ['you', 'you · informal', 'ти', 'тебе', 'тобі', 'тебе', 'тобою', 'тобі'],
  ['he', 'he', 'він', 'його/нього', 'йому', 'його/нього', 'ним', 'ньому/нім'],
  ['she', 'she', 'вона', 'її/неї', 'їй', 'її/неї', 'нею', 'ній'],
  ['it', 'it · neuter', 'воно', 'його/нього', 'йому', 'його/нього', 'ним', 'ньому/нім'],
  ['we', 'we', 'ми', 'нас', 'нам', 'нас', 'нами', 'нас'],
  ['you-all', 'you · pl. / polite', 'ви', 'вас', 'вам', 'вас', 'вами', 'вас'],
  ['they', 'they', 'вони', 'їх/них', 'їм', 'їх/них', 'ними', 'них'],
  ['self', 'oneself', '', 'себе', 'собі', 'себе', 'собою', 'собі'],
];

const selfExamples = {
  gen: 'Я купую це для себе.', dat: 'Він купує собі каву.', acc: 'Вона бачить себе в дзеркалі.',
  ins: 'Я беру воду із собою.', loc: 'Він несе рюкзак на собі.',
};

function personalCell(person, index) {
  const [id, , subject] = person;
  const key = cases[index].id;
  const [form, alt] = (person[index + 2] || '').split('/');
  if (key === 'voc') return {
    form: '—', note: id === 'you' || id === 'you-all' ? `Гей, ${subject}!` : '', examples: ['Брате, іди сюди!', 'Олено, дякую!'],
    tip: 'Personal pronouns have no distinct vocative ending. You can call out “Гей, ти!” or “Гей, ви!”; it’s a name or noun that changes.',
  };
  if (id === 'self') return form ? {
    form, examples: [selfExamples[key]], tip: 'Себе points back to the subject. It works for every person, gender and number.',
  } : {
    form: '—', note: 'no subject form', examples: ['Я бачу себе.', 'Вони бачать себе.'],
    tip: 'Себе refers back to a subject, so it can’t be the subject itself. Use я, ти, він and so on to say who acts.',
  };
  const third = ['he', 'she', 'it', 'they'].includes(id);
  const speaker = id === 'she' ? 'Він' : 'Вона';
  const cap = word => word[0].toUpperCase() + word.slice(1);
  switch (key) {
    case 'nom': return { form, examples: [`${cap(subject)} тут.`],
      tip: id === 'you-all' ? 'Use ви for a group or to address one person politely. The verb takes plural endings in both uses.' : '' };
    case 'gen': return {
      form, alt, note: `у ${alt || form}`,
      examples: [`${cap(form)} тут немає.`, `без ${alt || form}`, `у ${alt || form} є …`],
      tip: alt ? `Немає takes ${form} directly. After без or у the pronoun starts with н-: ${alt}. У + genitive marks the person who has something.` :
        `In у ${form} є …, the person who has something goes in the genitive, not the nominative.`,
    };
    case 'dat': return {
      form, note: third ? `завдяки ${form}` : '', examples: [`${cap(form)} подобається кава.`, `завдяки ${form}`],
      tip: `Кава is the subject. ${cap(form)} identifies who likes the coffee, literally “to whom” it’s pleasing.` +
        (third ? ` Even after завдяки (“thanks to”), keep ${form} without н-.` : ''),
    };
    case 'acc': return {
      form, alt, note: `про ${alt || form}`,
      examples: [`${speaker} бачить ${form}.`, `${speaker} говорить про ${alt || form}.`],
      tip: alt ? `Бачить takes ${form} directly. After про, the third-person pronoun gains н-: про ${alt}. The case stays accusative.` :
        `The form looks just like the genitive. Here бачить takes a direct object and про marks the topic.`,
    };
    case 'ins': return {
      form, note: third ? 'always н-' : `${id === 'i' ? 'зі' : 'з'} ${form}`, examples: [`${speaker} пишається ${form}.`, `${speaker} ${id === 'i' ? 'зі' : 'з'} ${form}.`],
      tip: third ? `The instrumental already starts with н-, even without з. Use ${form} in both examples.` : '',
    };
    case 'loc': return {
      form, alt, note: alt ? `also ${alt}` : `на ${form}`, examples: [`на ${form}`, ...(alt ? [`на ${alt}`] : [])],
      tip: alt ? `Both на ${form} and на ${alt} mean “on ${id === 'it' ? 'it' : 'him'}”.` :
        (id === 'she' ? 'Compare на ній (on her, location) with на неї (at her, as in дивлюся на неї).' : ''),
    };
  }
}

// Each agreement pattern gets a concrete example. More noun rows may share it.
export const patterns = [
  ['ma', 'Masculine · person', 'брат'], ['mi', 'Masculine · thing', 'телефон'],
  ['f', 'Feminine', 'сестра'], ['n', 'Neuter', 'місто'],
  ['pa', 'Plural · people', 'друзі'], ['pi', 'Plural · things', 'плани'],
  ['school', 'Feminine', 'школа', 'f'], ['parents', 'Plural · people', 'батьки', 'pa'],
  ['photo', 'Neuter · one', 'фото', 'n'], ['photos', 'Plural · things', 'фото', 'pi'],
];
const nouns = [
  ['ma', 'brother', 'брат', 'брата', 'братові/брату', 'брата', 'братом', 'братові/браті/брату', 'брате'],
  ['mi', 'phone', 'телефон', 'телефона/телефону', 'телефону/телефонові', 'телефон', 'телефоном', 'телефоні', 'телефоне'],
  ['f', 'sister', 'сестра', 'сестри', 'сестрі', 'сестру', 'сестрою', 'сестрі', 'сестро'],
  ['n', 'city', 'місто', 'міста', 'місту', 'місто', 'містом', 'місті', 'місто'],
  ['pa', 'friends', 'друзі', 'друзів', 'друзям', 'друзів', 'друзями', 'друзях', 'друзі'],
  ['pi', 'plans', 'плани', 'планів', 'планам', 'плани', 'планами', 'планах', 'плани'],
  ['ma', 'friend', 'друг', 'друга', 'другові/другу', 'друга', 'другом', 'другові/другу', 'друже'],
  ['f', 'school', 'школа', 'школи', 'школі', 'школу', 'школою', 'школі', 'школо'],
  ['pa', 'parents', 'батьки', 'батьків', 'батькам', 'батьків', 'батьками', 'батьках', 'батьки'],
  ['n', 'photo · sg.', ...Array(7).fill('фото')],
  ['pi', 'photos · pl.', ...Array(7).fill('фото')],
  ['n', 'sun', 'сонце', 'сонця', 'сонцю', 'сонце', 'сонцем', 'сонці', 'сонце'],
  ['f', 'coffee', 'кава', 'кави', 'каві', 'каву', 'кавою', 'каві', 'каво'],
  ['pi', 'apples', 'яблука', 'яблук', 'яблукам', 'яблука', 'яблуками', 'яблуках', 'яблука'],
  ['f', 'help', 'допомога', 'допомоги', 'допомозі', 'допомогу', 'допомогою', 'допомозі', 'допомого'],
  ['pi', 'years', 'роки', 'років', 'рокам', 'роки', 'роками', 'роках', 'роки'],
  ['mi', 'house', 'будинок', 'будинку', 'будинку', 'будинок', 'будинком', 'будинку', 'будинку'],
  ['mi', 'time', 'час', 'часу', 'часу', 'час', 'часом', 'часі', 'часе'],
  ['pi', 'affairs', 'справи', 'справ', 'справам', 'справи', 'справами', 'справах', 'справи'],
  ['f', 'jacket', 'куртка', 'куртки', 'куртці', 'куртку', 'курткою', 'куртці', 'куртко'],
  ['f', 'cup', 'чашка', 'чашки', 'чашці', 'чашку', 'чашкою', 'чашці', 'чашко'],
  ['n', 'mirror', 'дзеркало', 'дзеркала', 'дзеркалу', 'дзеркало', 'дзеркалом', 'дзеркалі', 'дзеркало'],
  ['f', 'water', 'вода', 'води', 'воді', 'воду', 'водою', 'воді', 'водо'],
  ['f', 'Anna', 'Анна', 'Анни', 'Анні', 'Анну', 'Анною', 'Анні', 'Анно'],
  ['f', 'Olena', 'Олена', 'Олени', 'Олені', 'Олену', 'Оленою', 'Олені', 'Олено'],
];

// Possessive paradigms: nominative, genitive, dative, instrumental, locative.
// Only feminine singular needs a separate accusative entry.
const possessives = [
  ['i', 'my', 'мій мого моєму моїм моєму/моїм', 'моя моєї моїй моєю моїй мою', 'моє', 'мої моїх моїм моїми моїх'],
  ['you', 'your · informal', 'твій твого твоєму твоїм твоєму/твоїм', 'твоя твоєї твоїй твоєю твоїй твою', 'твоє', 'твої твоїх твоїм твоїми твоїх'],
  ['he', 'his / its', 'його'],
  ['she', 'her', 'її'],
  ['we', 'our', 'наш нашого нашому нашим нашому/нашім', 'наша нашої нашій нашою нашій нашу', 'наше', 'наші наших нашим нашими наших'],
  ['you-all', 'your · pl. / polite', 'ваш вашого вашому вашим вашому/вашім', 'ваша вашої вашій вашою вашій вашу', 'ваше', 'ваші ваших вашим вашими ваших'],
  ['they', 'their', 'їхній їхнього їхньому їхнім їхньому/їхнім', 'їхня їхньої їхній їхньою їхній їхню', 'їхнє', 'їхні їхніх їхнім їхніми їхніх'],
  ['their-fixed', 'their · fixed', 'їх'],
  ['self', 'one’s own', 'свій свого своєму своїм своєму/своїм', 'своя своєї своїй своєю своїй свою', 'своє', 'свої своїх своїм своїми своїх'],
];

function agree([, , masculine, feminine, neuter, plural], pattern) {
  if (!feminine) return Array(7).fill(masculine);
  const base = pattern === 'f' ? feminine : pattern.startsWith('p') ? plural : masculine;
  const [first, gen, dat, ins, loc, femAcc] = base.split(' ');
  const nom = pattern === 'n' ? neuter : first;
  const acc = femAcc || (pattern.endsWith('a') ? gen : nom);
  return [nom, gen, dat, acc, ins, loc, nom];
}

function phraseCell(noun, index, modifier, owner) {
  const [pattern, , base] = noun;
  const key = cases[index].id;
  const [nounForm, ...otherNouns] = noun[index + 2].split('/');
  const [form, ...otherForms] = (modifier || noun[index + 2]).split('/');
  const phrase = modifier ? `${form} ${nounForm}` : nounForm;
  const location = ['місто', 'школа', 'дзеркало', 'чашка', 'будинок', 'час', 'справи', 'вода', 'кава'].includes(base) ? 'у' : 'на';
  const prefix = { nom: 'Це', gen: 'без', dat: 'завдяки', acc: 'Бачу', ins: 'перед', loc: location, voc: '' }[key];
  const self = owner?.[0] === 'self';
  const fixed = owner && !owner[3];
  const examples = [`${prefix} ${phrase}${key === 'voc' ? '!' : ''}`.trim()];
  const notes = [{
    nom: 'Це introduces the person or thing being identified.',
    gen: 'Без (“without”) takes the genitive.',
    dat: 'Завдяки (“thanks to”) takes the dative.',
    acc: 'Бачу takes a direct object.',
    ins: 'Перед (“in front of”) takes the instrumental.',
    loc: `${location === 'у' ? 'У' : 'На'} describes a location, not movement.`,
    voc: 'You’re addressing someone directly.',
  }[key]];
  if (self && key === 'nom') {
    examples[0] = `У мене є ${phrase}.`;
    notes[0] = 'The noun is the subject of є. Свій means “one’s own” and agrees with that noun.';
  }
  if (fixed) notes.push(`Possessive ${modifier} stays fixed, without н-. The noun carries the case.`);
  if (base === 'фото') notes.push('Фото never changes. The possessive shows number: твоє фото vs твої фото.');
  if (key === 'acc') {
    if (pattern.endsWith('a')) notes.push('For masculine singular people and plural people, accusative looks like genitive.');
    else if (pattern === 'f') notes.push('Here the feminine noun ends in -у. A changing possessive takes -ю or -у.');
    else notes.push('For these inanimate nouns the accusative looks like the nominative.');
  }
  if (key === 'voc') {
    if (self) {
      examples[0] = `${nounForm}!`;
      notes.push('Свій needs someone to refer back to. The table shows the agreement pattern; in direct address usually just use the noun.');
    } else if (modifier && !fixed) notes.push('The possessive keeps its nominative form.');
    if (!pattern.endsWith('a') && !['сестра', 'Анна', 'Олена'].includes(base)) notes.push('Addressing a thing is usually poetic.');
  }
  if (otherForms.length) notes.push(`Also correct here: ${otherForms.join(' or ')}.`);
  if (modifier && otherNouns.length) notes.push(`Other noun forms: ${otherNouns.join(', ')}.`);
  return { form, alt: otherForms.join('/'), note: modifier ? nounForm : otherForms.join(' / '),
    examples, tip: notes.join(' ') };
}

export const maps = [
  { id: 'personal', label: 'Personal', rows: personal.map(person => ({
    id: person[0], label: person[2] || 'себе', meaning: person[1], cells: cases.map((_, i) => personalCell(person, i)),
  })) },
  ...patterns.map(([id, description, nounLabel, pattern = id]) => {
    const noun = nouns.find(row => row[0] === pattern && row[2] === nounLabel);
    return { id, label: 'Possessive', description, nounLabel, rows: possessives.map(owner => {
      const forms = agree(owner, pattern);
      return { id: owner[0], label: owner[2].split(' ')[0], meaning: owner[1],
        cells: forms.map((form, i) => phraseCell(noun, i, form, owner)) };
    }) };
  }),
  { id: 'nouns', label: 'Nouns', rows: nouns.map(noun => ({
    id: `${noun[0]}-${noun[2]}`, label: noun[2], meaning: noun[1],
    cells: cases.map((_, i) => phraseCell(noun, i)),
  })) },
];

// A form alone cannot distinguish e.g. у неї from про неї. The deck supplies
// the case and, where needed, a possessive pattern or a particular row ID.
export function grammarTarget(word, caseId, qualifier) {
  const column = cases.findIndex(c => c.id === caseId);
  if (column < 0) return;
  const matches = [];
  for (const map of maps) {
    if (map.nounLabel && map.id !== qualifier) continue;
    for (const row of map.rows) {
      if (!map.nounLabel && qualifier && row.id !== qualifier) continue;
      const { form, alt } = row.cells[column];
      if ([form, ...(alt || '').split('/')].some(f => f.toLowerCase() === word.toLowerCase())) {
        matches.push({ map, row, column });
      }
    }
  }
  if (matches.length === 1) return matches[0];
}

export function grammarHash({ map, row, column }) {
  return `#grammar/${map.id}/${encodeURIComponent(row.id)}/${cases[column].id}`;
}

export function grammarFromHash(hash) {
  const [root, mapId, rowId, caseId] = hash.split('/');
  if (root !== '#grammar') return;
  const map = maps.find(m => m.id === mapId);
  const row = map?.rows.find(r => encodeURIComponent(r.id) === rowId);
  const column = cases.findIndex(c => c.id === caseId);
  if (row && column >= 0) return { map, row, column };
}
