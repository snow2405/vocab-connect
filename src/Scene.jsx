import React from 'react';

// Nameplates always show the dictionary form, never the case being tested.
const people = {
  i:       ['Я', '#ffc847', '#407bdb', '#ffdbb5', 'wave'],
  you:     ['ТИ', '#623e35', '#20867e', '#d79669', 'cap'],
  he:      ['ВІН', '#303048', '#9962c5', '#f6bd91', 'quiff'],
  she:     ['ВОНА', '#bf5238', '#df5e72', '#ffdab8', 'bob'],
  polite:  ['ВИ', '#8a8490', '#438593', '#f4c49f', 'quiff'],
  mother:  ['МАМА', '#827286', '#9575ba', '#f8cdad', 'bob'],
  brother: ['БРАТ', '#764428', '#60a181', '#ffce9c', 'curl'],
  sister:  ['СЕСТРА', '#513642', '#ae70a6', '#e7a379', 'buns'],
  anna:    ['АННА', '#513642', '#c87247', '#f1b281', 'buns'],
  olena:   ['ОЛЕНА', '#df9a44', '#318899', '#ffe1c2', 'bob'],
  father:  ['ТАТО', '#776458', '#497095', '#e3ae7d', 'wave'],
  // Supporting faces keep “we” distinct from “you”, and “they” from a
  // singular he/she in the same conversation.
  companion: [null, '#482d32', '#c48934', '#c57e53', 'bob'],
  peer:      [null, '#ae6c38', '#377eaf', '#ffdabb', 'curl'],
  colleague: [null, '#594046', '#648963', '#cb8860', 'buns'],
  friend:    [null, '#362f46', '#e07459', '#e4aa7b', 'wave'],
  pal:       [null, '#754337', '#7199ce', '#f3cb9f', 'buns'],
  buddy:     [null, '#dfac58', '#896bc8', '#ffddbc', 'curl'],
};
const groups = {
  we: ['МИ', 'i', 'companion'], plural: ['ВИ', 'you', 'pal'], they: ['ВОНИ', 'peer', 'colleague'],
  parents: ['БАТЬКИ', 'father', 'mother'], friends: ['ДРУЗІ', 'friend', 'pal', 'buddy'],
};
const roles = {
  I:'i', Me:'i', You:'you', He:'he', Him:'he', She:'she', Her:'she',
  We:'we', Us:'we', They:'they', Them:'they', 'You all':'plural', 'You (polite)':'polite',
  'About him':'he', 'About her':'she', 'About herself':'she', 'About himself':'he',
  'About me':'i', 'About you':'you', Anna:'anna', Brother:'brother', Sister:'sister',
  Parents:'parents', Friends:'friends', 'Many friends':'friends', Working:'Work',
  'What?':'Question', 'Things?':'Question',
};
const owners = { My:'i', Your:'you', His:'he', Her:'she', Our:'we', Their:'they', 'Olena’s':'olena' };

function Portrait({ id, funny }) {
  const [, hair, shirt, skin, style] = people[id];
  return <g stroke="#293753" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
    {style === 'bob' && <path fill={hair} d="M33 80Q21 21 63 16Q105 15 96 70L101 86Q66 102 26 85Z"/>}
    {style === 'buns' && [39,89].map(x => <circle key={x} cx={x} cy="27" r="14" fill={hair}/>)}
    <path d="M25 108Q26 82 53 80H76Q102 82 103 109Z" fill={shirt}/>
    <path d="M50 81Q64 100 78 81" stroke="white" strokeWidth="4" fill="none"/>
    <path d="M56 72V81Q64 90 72 81V72" fill={skin}/>
    <path d="M38 48C24 43 27 65 40 62C46 88 83 88 89 62C101 64 104 42 90 48Q90 19 64 19T38 48Z" fill={skin}/>
    <g fill={hair}>
      {style === 'wave' && <path d="M38 52Q28 37 40 28Q36 25 37 18L49 20Q56 8 85 11L79 17Q99 19 91 50L86 50L79 32Q64 45 42 40L42 51Z"/>}
      {style === 'cap' && <><path d="M36 49Q28 21 56 18Q94 12 92 49L85 53L82 35L44 37L42 53Z"/>
        <path d="M33 36Q34 10 65 10Q89 11 92 35Z" fill="#2fa69b"/>
        <path d="M35 34Q86 28 103 37Q101 43 84 41L35 40Z" fill="#9ce3ca"/>
        <path d="M64 15V25M59 20H69" stroke="white" strokeWidth="3"/></>}
      {style === 'quiff' && <path d="M38 52Q30 34 41 25Q53 10 81 11L78 17L90 14Q101 23 91 34L90 51L85 51L82 34Q58 40 46 33L42 51Z"/>}
      {style === 'bob' && <path d="M36 56Q26 18 60 14Q99 11 93 57Q76 44 68 28Q63 43 36 56Z"/>}
      {style === 'curl' && <path d="M36 51Q25 42 34 30Q28 18 46 21Q54 6 65 18Q81 7 86 22Q104 22 91 51L85 49L82 36Q75 44 65 36Q55 45 45 36L42 50Z"/>}
      {style === 'buns' && <path d="M38 53Q27 14 64 16Q100 14 90 52Q69 44 64 30Q55 46 38 53Z"/>}
    </g>
    <g fill="#293753" stroke="none">
      {funny ? <path d="M46 51L56 55L46 58M81 51L71 55L81 58" fill="none" stroke="#293753" strokeWidth="3"/> :
        <><ellipse cx="52" cy="54" rx="2.6" ry="3.8"/><ellipse cx="76" cy="54" rx="2.6" ry="3.8"/></>}
      <ellipse fill="#e67360" opacity=".48" cx="46" cy="61" rx="5" ry="2.5"/>
      <ellipse fill="#e67360" opacity=".48" cx="82" cy="61" rx="5" ry="2.5"/>
    </g>
    {funny ? <path d="M53 64Q64 68 75 64Q65 84 53 64Z" fill={red}/> : <path d="M59 66Q64 71 70 65" fill="none"/>}
    {style === 'quiff' && <g fill="none"><circle cx="51" cy="54" r="10"/><circle cx="77" cy="54" r="10"/><path d="M61 53H67"/></g>}
  </g>;
}

function Cast({ id, funny }) {
  const group = groups[id];
  if (!group) return <Portrait id={id} funny={funny}/>;
  return group.slice(1).map((person, index) =>
    <g key={person} transform={`translate(${group.length === 3 ? index*47-3 : [0,51,25][index]} ${index === 2 ? 40 : 26}) scale(${group.length === 3 ? .68 : .6})`}>
      <Portrait id={person}/>
    </g>);
}

// Small illustrations share a 64 × 64 drawing grid.
const gold='#ffcf59', blue='#8ebafa', red='#ff8a7e', green='#6ed5bf';
const sun = <><circle cx="32" cy="32" r="14" fill={gold}/><path d="M32 4V11M32 53V60M4 32H11M53 32H60M12 12L17 17M47 47L52 52M12 52L17 47M47 17L52 12"/></>;
const house = <><path fill="white" d="M13 30V56H51V30"/><path fill={red} d="M4 30L32 6L60 30H48L32 17L16 30Z"/><path fill={blue} d="M26 56V39H38V56Z"/></>;
const cup = <><path d="M47 25Q67 24 55 39L46 41M21 17Q14 11 21 5M33 17Q26 11 33 5M8 54H54"/><path fill={gold} d="M10 23H49Q50 52 32 53H26Q9 52 10 23Z"/></>;
const photo = <g className="scene-photo"><rect x="6" y="10" width="52" height="44" rx="5" fill={blue}/><circle cx="43" cy="22" r="6" fill={gold}/><path d="M7 46L23 28L34 40L42 33L57 48V53H7Z" fill={green}/></g>;
const apple = <g className="scene-apple"><path d="M32 21C7 6 4 34 18 52Q24 60 32 55Q43 60 50 48C66 12 40 14 32 21Z" fill={red}/><path d="M32 21L28 5M31 16Q33 2 49 5Q45 17 31 16Z" fill={green}/></g>;
const drawings = {
  Name:<><rect x="3" y="12" width="58" height="40" rx="6" fill="white"/><path fill={red} d="M4 24V18Q4 12 10 12H54Q60 12 60 18V24Z"/><text x="32" y="42" textAnchor="middle" fontSize="13" fontWeight="bold" stroke="none" fill="#293753">АННА</text></>,
  Sun:sun, Hot:sun, Home:house, House:house, School:<>{house}<path d="M32 9V1L48 5L33 9" fill={gold}/></>,
  Sky:<path fill="white" d="M14 46C-2 45 3 26 14 27C11 10 41 4 44 24C65 18 66 48 50 46Z"/>,
  Coffee:cup, Cup:cup,
  Brew:<><path d="M32 5C25 19 13 30 13 40A19 19 0 0 0 51 40C51 30 39 19 32 5Z" fill="#955d40"/><path d="M20 39Q19 48 28 51" stroke="#ffddaf"/></>,
  Photo:photo,
  Photos:<>
    <g transform="translate(-4 -1) scale(.71) rotate(-12 32 32)">{photo}</g>
    <g transform="translate(21 21) scale(.71) rotate(11 32 32)">{photo}</g>
  </>,
  Work:<><rect x="10" y="11" width="44" height="35" rx="4" fill={blue}/><path d="M10 46H54L61 54H3Z" fill="white"/><path d="M27 23L21 28L27 33M37 23L43 28L37 33"/></>,
  Ukrainian:<><path d="M8 60V8H55V42H8" fill={blue}/><path d="M8 25H55V42H8Z" fill={gold}/></>,
  Cold:<path stroke="#3975c7" d="M32 3V61M7 18L57 46M7 46L57 18M23 9L32 17L41 9M23 55L32 47L41 55M8 29L19 25L17 13M56 29L45 25L47 13M8 35L19 39L17 51M56 35L45 39L47 51"/>,
  Apples:<>
    <g transform="translate(14 -2) scale(.56)">{apple}</g>
    <g transform="translate(-2 24) scale(.6) rotate(-12 32 32)">{apple}</g>
    <g transform="translate(27 24) scale(.6) rotate(12 32 32)">{apple}</g>
  </>,
  Help:<path d="M23 6H41V23H58V41H41V58H23V41H6V23H23Z" fill={red}/>,
  '20':<><path d="M9 28H55V55H9Z" fill={gold}/><path d="M9 28Q4 46 19 37Q28 49 36 37Q56 49 55 28Z" fill={red}/><text x="32" y="25" fill="#293753" stroke="none" textAnchor="middle" fontWeight="bold" fontSize="24">20</text></>,
  Enter:<><path d="M25 54H54V8H25V17" fill={blue}/><path d="M4 33H40M30 22L41 33L30 44"/></>,
  Rest:<><path d="M7 22V55M57 38V55M8 47H57"/><path fill={blue} d="M8 33Q56 27 57 40V46H8Z"/><path d="M30 24L38 15H30M43 10H54L43 23H54"/></>,
  Swim:<><circle cx="46" cy="27" r="8" fill={gold}/><path d="M18 38L31 27L18 17L7 23"/><path stroke="#3568c6" d="M3 38Q10 47 17 38Q24 47 31 38Q38 47 45 38Q52 47 59 38M3 50Q10 59 17 50Q24 59 31 50Q38 59 45 50Q52 59 59 50"/></>,
  Phone:<><rect x="16" y="4" width="32" height="56" rx="6" fill={blue}/><path d="M27 10H37M30 53H34"/></>,
  Plans:<><rect x="8" y="12" width="48" height="44" rx="6" fill="white"/><path d="M9 24H55M20 6V16M44 6V16"/><path d="M16 33L19 36L25 30M16 45L19 48L25 42" stroke="#16856b"/><path d="M32 34H47M32 46H43"/></>,
  Time:<><circle cx="32" cy="32" r="25" fill={gold}/><path d="M32 14V32L43 40"/></>,
  Present:<><path d="M10 28H54V56H10Z" fill={red}/><path d="M6 18H58V30H6Z" fill={gold}/><path d="M32 56V18C2 17 25-8 32 18C43-8 62 17 32 18"/></>,
  Jacket:<><path d="M23 9L9 16L3 48L14 50L18 30V56H46V30L50 50L61 48L55 16L41 9Z" fill={blue}/><path d="M23 9L32 24L41 9M32 24V56"/></>,
  City:<><path d="M5 56V24H22V7H46V31H59V56Z" fill={blue}/><path d="M30 17H37M30 27H37M30 37H37M13 33V39M51 39V45"/></>,
  Mirror:<><path d="M32 41V58M21 59H43"/><rect x="10" y="2" width="44" height="49" rx="14" fill="#c8e7ff"/>
    <g transform="translate(57 4) scale(-.39 .39)"><Portrait id="she"/></g>
    <path d="M15 19L24 9M40 43L48 34" stroke="white"/></>,
  Water:<path d="M32 4Q5 34 15 48C25 65 52 58 51 40Q50 26 32 4Z" fill={blue}/>,
  Question:<><circle cx="32" cy="32" r="26" fill={gold}/><path d="M22 24C22 9 51 15 40 28L32 35V39M32 47V48" strokeWidth="5"/></>,
};

// The owner is part of the illustrated phrase, not a third participant
// in the action. Keep the noun's number and show the owner in dictionary form.
function describe(label) {
  const [first, ...rest] = label.split(' ');
  const owner = rest.length ? owners[first] : null;
  const noun = owner ? rest.join(' ').replace(/^(own|funny) /, '') : label.replace(/^A /, '');
  const key = noun[0].toUpperCase() + noun.slice(1);
  const id = roles[key] ?? key;
  if (!people[id] && !groups[id] && !drawings[id]) {
    throw new Error(`Missing situation drawing for "${label}"`);
  }
  return { id, owner, funny: rest.includes('funny') };
}

function Owner({ id }) {
  return <div className="scene-owner" aria-hidden="true">
    <svg viewBox="0 0 128 116"><Cast id={id}/></svg>
    <span lang="uk">{(people[id] ?? groups[id])[0]}</span>
  </div>;
}

function Illustration({ label, drawing }) {
  const { id, owner, funny } = describe(drawing ?? label);
  const name = people[id]?.[0] || groups[id]?.[0] || (id === 'Sun' && 'ВОНО');
  return <div className="actor">
    <svg viewBox="0 0 128 132" aria-hidden="true">
      <circle cx="64" cy="63" r="54" fill="#e6efff"/>
      {people[id] || groups[id] ? <Cast id={id} funny={funny}/> :
          <g transform="translate(20 18) scale(1.38)" stroke="#293753" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none">{drawings[id]}</g>}
      {name && <><rect x="15" y="96" width="98" height="32" rx="11" fill="#233e70" stroke="#fff" strokeWidth="3"/>
        <text x="64" y="118" fill="white" textAnchor="middle" fontSize="16" fontWeight="700" lang="uk">{name}</text></>}
    </svg>
    {owner && <Owner id={owner}/>}
    <span className="sr-only" lang={name && !owner ? 'uk' : 'en'}>{name && !owner ? name : label}</span>
  </div>;
}

function ActionArrow({ card }) {
  const backToSelf = card.category === 'Reflexives' && ['Coffee', 'Water'].includes(card.right);
  const absent = card.cue === 'немає' || card.cue.endsWith(' без');
  return <svg viewBox={backToSelf ? '0 0 126 36' : '0 0 126 16'} aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    {absent ? <>
      <path d="M3 8H49M77 8H122" strokeDasharray="5 5"/>
      <path d="M57 2L69 14M69 2L57 14" stroke="#b94b47"/>
    </> : <path d="M3 8H122M115 2L123 8L115 14" transform={card.cue === 'іде від' ? 'translate(126) scale(-1 1)' : undefined}/>}
    {backToSelf && <path d="M119 18Q119 28 106 28H4M11 22L3 28L11 34" stroke="#20867e"/>}
  </svg>;
}

export function Scene({ card }) {
  return <div className="situation-scene">
    {card.bubble && <div className="scene-bubble">
      {card.bubble.startsWith('About ') ? <Illustration label={card.bubble}/> : <span lang="uk">{card.bubble}</span>}
    </div>}
    <div className="scene-flow">
      <Illustration label={card.left} drawing={card.left === 'Coffee' ? 'Brew' : undefined}/>
      <div className="scene-link">
        <strong lang="uk">{card.cue}</strong>
        <small lang="en">({card.action})</small>
        <ActionArrow card={card}/>
      </div>
      <Illustration label={card.right} drawing={card.action === 'is called' ? 'Name' : undefined}/>
    </div>
  </div>;
}
