import React, { useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import { cases, maps, patterns } from './grammar.js';
import './grammar.css';

const topics = [{ id: 'case-map', name: 'Personal pronouns, cases & more', View: CaseMap }];
const views = ['Personal', 'Possessive', 'Nouns'];

export function Grammar({ initialSelection, embedded = false }) {
  const [topic, setTopic] = useState(topics[0].id);
  const { View } = topics.find(item => item.id === topic);
  return <section className="grammar" aria-label="Grammar">
    {!embedded && <select className="grammar-topic" aria-label="Grammar topic" value={topic} onChange={e => setTopic(e.target.value)}>
      {topics.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </select>}
    <View initialSelection={initialSelection}/>
  </section>;
}

function CaseMap({ initialSelection }) {
  const [pattern, setPattern] = useState(initialSelection?.map.nounLabel ? initialSelection.map.id : 'ma');
  const [selection, setSelection] = useState(initialSelection ?? { map: maps[0], row: maps[0].rows.find(r => r.id === 'she'), column: 3 });
  const [zoom, setZoom] = useState(100);
  const { map, row, column } = selection;
  const item = cases[column];
  const cell = row.cells[column];

  function choose(nextMap, nextRow, nextColumn) {
    if (nextMap.nounLabel) setPattern(nextMap.id);
    setSelection({ map: nextMap, row: nextRow, column: nextColumn });
  }
  function changeMap(id) {
    const next = maps.find(m => m.id === id);
    const same = next.rows.find(r => r.id === row.id);
    const fallback = next.nounLabel ? 'you' : 'she';
    choose(next, same ?? next.rows.find(r => r.id === fallback) ?? next.rows[0], column);
  }

  return <>
    <div className="map-tools">
      <div className="map-views" role="group" aria-label="Table">
        {views.map(label => <button key={label} aria-pressed={map.label === label}
          onClick={() => changeMap(label === 'Possessive' ? pattern : label.toLowerCase())}>{label}</button>)}
      </div>
      {map.nounLabel && <select className="map-pattern" aria-label="Possessed noun" value={pattern} onChange={e => changeMap(e.target.value)}>
        {patterns.map(([id, description, noun]) => <option key={id} value={id}>{noun} · {description}</option>)}
      </select>}
      <div className="map-zoom" role="group" aria-label="Table zoom">
        <button aria-label="Zoom out" disabled={zoom <= 70} onClick={() => setZoom(zoom - 10)}><Minus size={16}/></button>
        <button aria-label="Reset zoom" title="Reset zoom" onClick={() => setZoom(100)}>{zoom}%</button>
        <button aria-label="Zoom in" disabled={zoom >= 180} onClick={() => setZoom(zoom + 10)}><Plus size={16}/></button>
      </div>
    </div>
    <CaseTable selection={selection} zoom={zoom} onPick={choose}/>
    <div className="map-detail" data-case={item.id}>
      <div className="map-identity">
        <select aria-label="Jump to case" value={column} onChange={e => choose(map, row, Number(e.target.value))}>
          {cases.map((c, i) => <option key={c.id} value={i}>{c.en} · {c.uk}</option>)}
        </select>
        <h2 lang="uk">{row.label} → {cell.form}{map.id === 'personal' && cell.alt && ` / ${cell.alt}`}{map.nounLabel && ` ${cell.note}`}</h2>
      </div>
      <div className="map-rule" aria-live="polite" aria-atomic="true">
        <div lang="uk">{cell.examples.map(example => <b key={example}>{example}</b>)}</div>
        <p>{(cell.tip || item.rule).split(/(\p{Script=Cyrillic}[\p{Script=Cyrillic}’ʼ']*)/u)
          .map((part, i) => i % 2 ? <strong key={i} lang="uk">{part}</strong> : part)}</p>
      </div>
    </div>
    <p className="map-hint">Tap a form for examples. Drag or scroll to move. Brackets show a usage or variant.</p>
    <ReferenceNotes/>
  </>;
}

function CaseTable({ selection, zoom, onPick }) {
  const { map, row, column } = selection;
  const frame = useRef(null);
  const drag = useRef(null);
  const center = useRef(null);

  // Zoom around a visible selection. After the learner has panned away,
  // preserve the viewport center instead of pulling them back.
  useLayoutEffect(() => {
    const el = frame.current;
    const table = el.querySelector('table');
    if (center.current && center.current.zoom !== zoom && !center.current.selectedVisible) {
      el.scrollLeft = center.current.x * table.offsetWidth - el.clientWidth / 2;
      el.scrollTop = center.current.y * table.offsetHeight - el.clientHeight / 2;
    } else {
      const cell = el.querySelector('td.is-selected');
      const corner = el.querySelector('th');
      const x = cell.offsetLeft - el.scrollLeft;
      const y = cell.offsetTop - el.scrollTop;
      if (x < corner.offsetWidth || x + cell.offsetWidth > el.clientWidth) {
        // Align to a column edge rather than leaving half a word under the row header.
        let first = cell;
        while (first.previousElementSibling?.tagName === 'TD' &&
          cell.offsetLeft + cell.offsetWidth - first.previousElementSibling.offsetLeft <= el.clientWidth - corner.offsetWidth) {
          first = first.previousElementSibling;
        }
        const extra = Math.max(0, cell.offsetWidth + corner.offsetWidth - el.clientWidth);
        el.scrollLeft = first.offsetLeft - corner.offsetWidth + extra / 2;
      }
      if (y < corner.offsetHeight || y + cell.offsetHeight > el.clientHeight)
        el.scrollTop = cell.offsetTop - (el.clientHeight + corner.offsetHeight - cell.offsetHeight) / 2;
    }
    rememberCenter();
  }, [selection, zoom]);

  function rememberCenter() {
    const el = frame.current;
    const table = el.querySelector('table');
    const cell = el.querySelector('td.is-selected');
    const corner = el.querySelector('th');
    const x = cell.offsetLeft + cell.offsetWidth / 2 - el.scrollLeft;
    const y = cell.offsetTop + cell.offsetHeight / 2 - el.scrollTop;
    center.current = { zoom, selectedVisible: x > corner.offsetWidth && x < el.clientWidth && y > corner.offsetHeight && y < el.clientHeight,
      x: (el.scrollLeft + el.clientWidth / 2) / table.offsetWidth,
      y: (el.scrollTop + el.clientHeight / 2) / table.offsetHeight };
  }
  function startDrag(e) {
    drag.current = null;
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target === frame.current) return;
    drag.current = { x: e.clientX, y: e.clientY, left: frame.current.scrollLeft, top: frame.current.scrollTop };
  }
  function move(e) {
    const d = drag.current;
    if (!d || !(e.buttons & 1)) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    d.moved = true;
    frame.current.setPointerCapture(e.pointerId);
    frame.current.scrollLeft = d.left - dx;
    frame.current.scrollTop = d.top - dy;
  }
  return <div className="map-frame" ref={frame} tabIndex={0} role="region" aria-label="Scrollable case map"
    onScroll={rememberCenter} onPointerDown={startDrag} onPointerMove={move} onPointerCancel={() => { drag.current = null; }}
    onClickCapture={e => { if (drag.current?.moved && e.detail) e.stopPropagation(); }}>
    <table style={{ fontSize: `${zoom}%` }}>
      <caption className="sr-only">{map.label} · seven Ukrainian cases {map.nounLabel}</caption>
      <thead><tr>
        <th scope="col">{map.nounLabel ? 'Whose?' : map.id === 'personal' ? 'Person' : 'Noun'}</th>
        {cases.map((c, i) => <th scope="col" key={c.id} data-case={c.id} className={column === i ? 'is-active' : ''}>
          <button onClick={() => onPick(map, row, i)}>{c.en}<small lang="uk">{c.question}</small></button>
        </th>)}
      </tr></thead>
      <tbody>{map.rows.map(r => <tr key={r.id} className={row === r ? 'is-active' : ''}>
        <th scope="row"><button onClick={() => onPick(map, r, column)}>
          <span lang="uk">{r.label}</span><small>{r.meaning}</small>
        </button></th>
        {r.cells.map(({ form, note }, i) => {
          const active = row === r && column === i;
          return <td key={i} data-case={cases[i].id} className={active ? 'is-selected' : column === i ? 'is-active' : ''}>
            <button aria-pressed={active} aria-label={`${r.meaning}, ${cases[i].en}: ${form} ${note || ''}`}
              onClick={() => onPick(map, r, i)}>
              <span lang="uk">{form}</span>
              {note && <small>{map.nounLabel ? note : `(${note})`}</small>}
            </button>
          </td>;
        })}
      </tr>)}</tbody>
    </table>
  </div>;
}

function OwnerOverview() {
  const columns = patterns.filter(([id]) => ['ma', 'f', 'n', 'pa'].includes(id)).map(([id]) => maps.find(m => m.id === id));
  return <div className="owner-overview" tabIndex={0} role="region" aria-label="Possessive endings">
    <table lang="uk">
      <thead><tr><th scope="col">Хто?</th>
        {columns.map(m => <th scope="col" key={m.id}>{m.nounLabel}</th>)}
      </tr></thead>
      <tbody>{columns[0].rows.map((r, i) => <tr key={r.id}>
        <th scope="row">{({ he: 'він / воно', self: 'будь-хто', 'their-fixed': 'вони' })[r.id] ??
          maps[0].rows.find(p => p.id === r.id).label}</th>
        {columns.map(m => <td key={m.id}>{m.rows[i].cells[0].form}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

function ReferenceNotes() {
  return <div className="map-notes">
    <details>
      <summary><ChevronDown size={17}/>Why її becomes неї, but not in про її брата</summary>
      <p><b>Бачу її.</b> I see her. <b>Говорю про неї.</b> I’m talking about her. Both are accusative. After про the pronoun itself takes н-.</p>
      <p><b>Говорю про її брата.</b> I’m talking about her brother. Про governs брата. Here її means “her” as in “her brother”, so it stays unchanged.</p>
      <p>In the genitive and accusative, compare <b>його → до нього</b>, <b>її → без неї</b>, <b>їх → про них</b>. Instrumental <b>ним, нею, ними</b> always have н-. Dative <b>завдяки йому, їй, їм</b> do not.</p>
    </details>
    <details>
      <summary><ChevronDown size={17}/>Вона, її, їй or у неї?</summary>
      <p><b>Вона хоче каву.</b> She wants coffee. The person wanting it is the subject (nominative).</p>
      <p><b>Я бачу її.</b> I see her. She’s the direct object (accusative).</p>
      <p><b>Їй подобається кава.</b> She likes coffee. The coffee is pleasing to her (dative).</p>
      <p><b>У неї є кава.</b> She has coffee. У + genitive identifies the person who has it. Compare <b>вона має каву</b>, where the owner is the subject.</p>
    </details>
    <details>
      <summary><ChevronDown size={17}/>Which case follows a preposition?</summary>
      <p><b>Genitive:</b> без тебе, до нього, від неї, для нас, замість них. <b>Dative:</b> завдяки їй, всупереч йому.</p>
      <p><b>Accusative:</b> про мене, через тебе. <b>Instrumental:</b> зі мною, перед нами, поруч із нею.</p>
      <p><b>Location vs direction:</b> у місті (in the city, locative) → у місто (into the city, accusative). На столі (on the table) → на стіл (onto the table).</p>
      <p><b>З</b> can mean “with” (з братом, instrumental) or “from” (з міста, genitive). The meaning decides the case.</p>
    </details>
    <details>
      <summary><ChevronDown size={17}/>Твій, твоя, твоє, твої — what changes?</summary>
      <p>The noun sets the gender and number, not the owner. Compare <b>твій брат, твоя сестра, твоє місто, твої друзі</b>. The role of the whole phrase sets the case.</p>
      <OwnerOverview/>
      <p><b>Бачу твого брата</b> but <b>бачу твій телефон</b>. Both objects are masculine singular. The person takes a genitive-looking accusative; the thing keeps its nominative shape.</p>
      <p><b>Бачу твоїх друзів</b> but <b>бачу твої фото</b>. The same contrast applies to plural people and things. In the possessive table, change the noun to compare.</p>
      <p><b>Його, її, їх</b> as possessives stay fixed. <b>Їхній</b> also means “their” but agrees with the noun: їхня сестра, їхнього брата.</p>
    </details>
    <details>
      <summary><ChevronDown size={17}/>Себе or свій? Referring back to the subject</summary>
      <p><b>Вона бачить себе.</b> She sees herself. Себе is the object. <b>Вона купує собі каву.</b> She buys herself coffee. Собі is the recipient.</p>
      <p><b>Вона бачить свого брата.</b> She sees her own brother. Свій points back to the subject, but its ending agrees with брата. <b>Вона бачить її брата</b> normally refers to another woman’s brother.</p>
    </details>
    <details>
      <summary><ChevronDown size={17}/>All seven cases at a glance</summary>
      {cases.map(c => <p key={c.id} data-case={c.id}><b>{c.en} · {c.uk}</b> — {c.rule}</p>)}
    </details>
  </div>;
}
