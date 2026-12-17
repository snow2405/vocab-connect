import React, { useEffect, useRef, useState } from 'react';
import { Check, X, ArrowLeft, ArrowRight } from 'lucide-react';
import source from '../situations.tsv?raw';
import { parseSituations, makeRound, selectTopics } from './situations.js';
import { Scene } from './Scene.jsx';
import { Grammar } from './Grammar.jsx';
import { cases, grammarFromHash, grammarHash } from './grammar.js';
import './situations.css';

const cards = parseSituations(source);
const categories = [...new Set(cards.map(card => card.category))];

function LinkedText({ text, links, explanation = false }) {
  const emphasis = /(\b(?:nominative|accusative|dative|genitive|instrumental|locative|vocative)\b|\p{Script=Cyrillic}[\p{Script=Cyrillic}’ʼ']*)/iu;
  let lastWord;
  return text.split(emphasis).map((part, i) => {
    if (i % 2 === 0) return part;
    const word = part.toLowerCase();
    const column = cases.findIndex(c => c.en.toLowerCase() === word);
    const caseName = column !== -1;
    if (links.has(word)) lastWord = links.get(word);
    // A comparison such as “locative looks like the dative” also links
    // to the second case in the same row, not the first search result.
    const target = caseName && lastWord ? { ...lastWord, column } : links.get(word);
    if (target) {
      const item = cases[target.column];
      return <a key={i} className="case-link" lang={caseName ? 'en' : 'uk'} data-case={item.id}
        href={grammarHash(target)} title={`${item.en} · ${item.uk}`}>{part}</a>;
    }
    if (!explanation) return part;
    return <b key={i} data-case={cases[column]?.id} lang={caseName ? 'en' : 'uk'}>{part}</b>;
  });
}

// Native fragment navigation gives the Back button and the browser's back
// gesture the same behaviour. Keep the answered round mounted underneath.
function RoundReference() {
  const dialog = useRef(null);
  const [target, setTarget] = useState(null);
  useEffect(() => {
    function navigate() {
      const next = grammarFromHash(location.hash);
      // The case table measures its viewport on mount to reveal the linked cell.
      if (next) {
        dialog.current.showModal();
        dialog.current.scrollTop = 0;
      } else dialog.current.close();
      setTarget(next);
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  return <dialog ref={dialog} className="round-reference" aria-label="Grammar reference"
    onCancel={e => { e.preventDefault(); history.back(); }}>
    <div className="app">
      <div className="reference-bar">
        <button onClick={() => history.back()}><ArrowLeft size={17}/> Back</button>
      </div>
      {target && <Grammar embedded initialSelection={target}/>}
    </div>
  </dialog>;
}

export function Situations({ header, fullscreenSetting, enterFullscreen, onExit }) {
  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [missed, setMissed] = useState([]);
  const pool = selectTopics(cards, topics);

  function toggleTopic(topic) {
    const next = topics.includes(topic) ? topics.filter(t => t !== topic) : [...topics, topic];
    setTopics(next.length === categories.length ? [] : next);
  }
  function start(retry = false) {
    enterFullscreen();
    setQuestions(makeRound(retry ? missed : pool));
    setIndex(0);
    setPicked(null);
    setMissed([]);
    window.scrollTo(0, 0);
  }
  function exit() {
    onExit();
    setQuestions(null);
  }

  if (!questions) {
    const sample = topics.length ? pool[0] : cards.find(c => c.bubble === 'About him');
    return <>{header}
      <section className="situation-setup" aria-label="Situation settings">
        <Scene card={sample}/>
        <div className="situation-options">
          <h2>Read the scene</h2>
          <p>Tap the correct sentence to see the translation.</p>
          <div className="topic-picker" role="group" aria-label="Practice topics">
            <button aria-pressed={!topics.length} onClick={() => setTopics([])}>All topics</button>
            {categories.map(topic => <button key={topic} aria-pressed={topics.includes(topic)}
              onClick={() => toggleTopic(topic)}>{topic}</button>)}
          </div>
          <button className="primary situation-start" onClick={() => start()}>Start · {pool.length} cards</button>
          {fullscreenSetting}
        </div>
      </section>
    </>;
  }

  const current = questions[index];
  const total = questions.length;
  const heading = <div className="play-header">
    <div className="progress" role="status">{Math.min(index + 1, total)} / {total}</div>
    <button className="exit-button" aria-label="Exit round and show settings" onClick={exit}>×</button>
  </div>;
  if (!current) return <section className="situation-round">{heading}
    <div className="complete">
      <h2>{total - missed.length} of {total} correct</h2>
      <div className="situation-finish">
        {missed.length > 0 && <button className="primary" onClick={() => start(true)}>Retry missed · {missed.length}</button>}
        <button className={missed.length ? 'text-button' : 'primary'} onClick={() => start()}>Play again</button>
        <button className="text-button" onClick={exit}>Change topics</button>
      </div>
    </div>
  </section>;

  const { card, choices, why } = current;
  function pick(sentence) {
    if (picked) return;
    setPicked(sentence);
    if (sentence !== card.sentence) setMissed(prev => [...prev, card]);
  }
  function next() {
    setPicked(null);
    setIndex(index + 1);
    window.scrollTo(0, 0);
  }
  return <section className="situation-round" aria-label="Situation round">
    {heading}
    <div className="scene-meter"><div style={{width:`${100 * (index + Number(!!picked)) / total}%`}}/></div>
    <Scene card={card}/>
    <div className="scene-choices" role="group" aria-label="Choose the matching sentence" key={index}>
      {choices.map(sentence => {
        const correct = picked && sentence === card.sentence;
        const wrong = picked === sentence && !correct;
        if (correct) return <div key={sentence} lang="uk" className="tile correct">
          <span><LinkedText text={sentence} links={card.links}/></span>
          <Check aria-hidden="true" size={18}/>
        </div>;
        return <button key={sentence} lang="uk" disabled={!!picked} onClick={() => pick(sentence)}
          className={`tile ${wrong ? 'wrong' : ''}`}>
          {sentence}
          {wrong && <X aria-hidden="true" size={18}/>}
        </button>;
      })}
    </div>
    {picked && <div className="scene-result">
      <div role="status" lang="en">
        <div className="scene-explanation">
          <strong>{picked === card.sentence ? 'Correct: ' : 'Not quite: '}</strong>
          <span className="sr-only" lang="uk">{card.sentence} </span>
          <LinkedText text={why} links={card.links} explanation/>
        </div>
        <div className="scene-translation">{card.translation}</div>
      </div>
      <button className="primary" onClick={next} autoFocus>{index + 1 === total ? 'Results' : 'Next'} <ArrowRight size={16}/></button>
    </div>}
    {picked && <RoundReference/>}
  </section>;
}
