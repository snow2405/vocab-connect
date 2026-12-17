import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AudioLines, Volume2, VolumeX } from 'lucide-react';
import initialCSV from '../natulang-11-20.csv?raw';
import firstCSV from '../natulang-1-10.csv?raw';
import prepplyCSV from '../prepply-cards.txt?raw';
import prepply2CSV from '../prepply-2.txt?raw';
import prepply3CSV from '../prepply-3.txt?raw';
import prepply4CSV from '../prepply-4.txt?raw';
import prepply5CSV from '../prepply-5.txt?raw';
import thirdCSV from '../natulang-21-30.csv?raw';
import { audioMap } from './audioMap.js';
import { completeMatch, createRound, fixedLayout, fixedMatches, matches, normalizeAudioText, parseCards, REFILL_BATCH, resizeFixedRound } from './game';
import { addSets, ALL_SET_ID, combineSets, loadLibrary, LIBRARY_STORAGE } from './library';
import './styles.css';
import { Situations } from './Situations.jsx';
import { Grammar } from './Grammar.jsx';
import { grammarFromHash } from './grammar.js';

const BUILTIN_SETS = [
  { id: 'quizlet-1238239039', name: 'natulang 1–10', cards: parseCards(firstCSV) },
  { id: 'quizlet-1238943914', name: 'natulang 11–20', cards: parseCards(initialCSV) },
  { id: 'quizlet-1243582177', name: 'natulang 21–30', cards: parseCards(thirdCSV) },
  { id: 'prepply-cards', name: 'prepply 1', cards: parseCards(prepplyCSV) },
  { id: 'prepply-2', name: 'prepply 2', cards: parseCards(prepply2CSV) },
  { id: 'prepply-3', name: 'prepply 3', cards: parseCards(prepply3CSV) },
  { id: 'prepply-4', name: 'prepply 4', cards: parseCards(prepply4CSV) },
  { id: 'prepply-5', name: 'prepply 5', cards: parseCards(prepply5CSV) },
];
const DEFAULT_ALL_KEY = 'connect-default-all-v1';
function initialLibrary() {
  try {
    const loaded = loadLibrary(localStorage, BUILTIN_SETS);
    // One-time migration: open on the combined "all" set after this update.
    if (localStorage.getItem(DEFAULT_ALL_KEY) !== '1') {
      localStorage.setItem(DEFAULT_ALL_KEY, '1');
      return { ...loaded, selectedId: ALL_SET_ID };
    }
    return loaded;
  } catch { return { sets: BUILTIN_SETS, selectedId: ALL_SET_ID }; }
}

function App() {
  const [library, setLibrary] = useState(initialLibrary);
  const allSet = useMemo(() => combineSets(library.sets), [library.sets]);
  const availableSets = useMemo(() => [allSet, ...library.sets], [allSet, library.sets]);
  const set = availableSets.find(s => s.id === library.selectedId) || availableSets[0];
  const [mode, setMode] = useState('all');
  const [custom, setCustom] = useState('20');
  const [boardMode, setBoardMode] = useState('fixed');
  const [viewport, setViewport] = useState(() => ({ width: innerWidth, height: innerHeight }));
  const mobile = viewport.width <= 750;
  const layout = fixedLayout(viewport.width, viewport.height, mobile);
  const [game, setGame] = useState(null);
  const [initialGrammar, setInitialGrammar] = useState(() => grammarFromHash(location.hash));
  const [section, setSection] = useState(initialGrammar ? 'Grammar' : 'Match');
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(() => {
    try { return localStorage.getItem('connect-fullscreen') === 'true'; } catch { return false; }
  });
  const [pageRefill, setPageRefill] = useState(() => {
    try { return localStorage.getItem('connect-page-refill') === 'true'; } catch { return false; }
  });
  const [notice, setNotice] = useState('');
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem('connect-muted') === 'true'; } catch { return false; }
  });
  const feedbackTimer = useRef(null);
  const audioRef = useRef(null);
  const done = game && game.completed === game.total;
  const requested = mode === 'all' ? set.cards.length : Number(mode === 'custom' ? custom : mode);
  const count = Math.min(set.cards.length, requested);
  const validCount = Number.isInteger(requested) && requested > 0;

  useEffect(() => {
    try { localStorage.setItem(LIBRARY_STORAGE, JSON.stringify(library)); }
    catch { setNotice('Browser storage is unavailable. Your imported sets won’t be saved after reload.'); }
  }, [library]);
  useEffect(() => () => {
    clearTimeout(feedbackTimer.current);
    if (audioRef.current) audioRef.current.pause();
  }, []);

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
  }

  function speak(text) {
    if (muted) return;
    const src = audioMap[normalizeAudioText(text)];
    if (!src) return;
    stopAudio();
    const audio = new Audio(src);
    audioRef.current = audio;
    audio.play().catch(() => {});
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    try { localStorage.setItem('connect-muted', String(next)); } catch {}
    if (next) stopAudio();
  }
  useEffect(() => {
    const onResize = () => setViewport({ width: innerWidth, height: innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  useEffect(() => {
    if (!game?.fixed || done) return;
    setGame(current => {
      if (!current?.fixed || current.tiles.length === layout.capacity) return current;
      clearTimeout(feedbackTimer.current);
      setSelected(null);
      setFeedback(null);
      return resizeFixedRound(current, layout.capacity);
    });
  }, [layout.columns, layout.rows, done]);
  useEffect(() => {
    const handler = e => {
      if (e.key === 'Escape') { setSelected(null); setImportOpen(false); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  function enterFullscreen() {
    if (fullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        setNotice('Fullscreen isn’t available in this browser.');
      });
    }
  }

  function start() {
    if (!validCount) return;
    enterFullscreen();
    clearTimeout(feedbackTimer.current);
    stopAudio();
    setSelected(null);
    setFeedback(null);
    setNotice('');
    setGame(createRound(set.cards, count, boardMode === 'fixed', layout.capacity, REFILL_BATCH, pageRefill));
  }

  function exit() {
    clearTimeout(feedbackTimer.current);
    stopAudio();
    setGame(null);
    setSelected(null);
    setFeedback(null);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }

  function choose(tile) {
    if (feedback || done || game.matched.includes(tile.id)) return;
    speak(tile.text);
    if (!selected) { setSelected(tile); return; }
    if (selected.id === tile.id) { setSelected(null); return; }
    const correct = game.fixed ? fixedMatches(selected, tile, game.tiles) : matches(selected, tile, set.cards);
    const ids = [selected.id, tile.id];
    setFeedback({ ids, correct });
    feedbackTimer.current = setTimeout(() => {
      if (correct) setGame(g => completeMatch(g, ids, g.tiles.length, g.refillBatch || 3));
      setSelected(null);
      setFeedback(null);
    }, correct ? 250 : 600);
  }

  function importSets(incoming) {
    const next = addSets(library.sets, incoming);
    setLibrary(next);
    clearTimeout(feedbackTimer.current);
    setGame(null);
    setSelected(null);
    setFeedback(null);
    setImportOpen(false);
  }

  const header = <><header className="header">
      <div className="brand">
        <span className="brand-mark"><AudioLines size={20} /></span>
        <div><h1>Connect</h1><span className="brand-sub">Ukrainian vocabulary</span></div>
      </div>
      {section === 'Match' && <div className="header-actions">
        <MuteButton muted={muted} onClick={toggleMute} />
        <button className="text-button" onClick={() => setImportOpen(true)}>Import set</button>
      </div>}
    </header>
    <div className="game-switch" role="group" aria-label="Section">
      {['Match', 'Situations', 'Grammar'].map(name =>
        <button key={name} aria-pressed={section === name} onClick={() => {
          if (initialGrammar && name !== 'Grammar') {
            history.replaceState(null, '', location.pathname + location.search);
            setInitialGrammar(null);
          }
          setSection(name);
        }}>{name}</button>)}
    </div></>;

  const fullscreenSetting = <label className="fullscreen-setting">
    <input type="checkbox" checked={fullscreen} onChange={e => {
      setFullscreen(e.target.checked);
      try { localStorage.setItem('connect-fullscreen', String(e.target.checked)); } catch {}
    }} />
    Play in fullscreen
  </label>;

  if (section === 'Grammar') return <main className="app">{header}<Grammar initialSelection={initialGrammar}/></main>;

  if (section === 'Situations') return <main className="app">
    <Situations header={header} fullscreenSetting={fullscreenSetting} enterFullscreen={enterFullscreen} onExit={exit} />
    {notice && <p className="hint" role="status">{notice}</p>}
  </main>;

  return <main className={`app ${game ? 'playing' : ''} ${game?.fixed ? 'fixed-board' : ''} ${muted ? 'muted' : ''}`}>
    {!game && <>{header}
    <section className="setup" aria-label="Round settings">
      <div className="set-info">
        <select className="set-selector" aria-label="Vocabulary set" value={set.id} onChange={e => setLibrary(l => ({ ...l, selectedId: e.target.value }))}>
          {availableSets.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <span>{set.cards.length} pairs</span>
      </div>
      <div className="controls">
        <label className="pair-control">Mode
          <select value={boardMode} onChange={e => setBoardMode(e.target.value)}>
            <option value="scrolling">Scrolling</option>
            <option value="fixed">Infinite-fixed</option>
          </select>
        </label>
        <label className="pair-control">Pairs
          <select value={mode} onChange={e => setMode(e.target.value)}>
            <option value="6">6</option>
            <option value="custom">Custom</option>
            <option value="50">50</option>
            <option value="all">All</option>
          </select>
        </label>
        {mode === 'custom' && <input className="custom-count" aria-label="Number of pairs" type="number" min="1" max={set.cards.length} value={custom} onChange={e => setCustom(e.target.value)} />}
        <button className="primary" disabled={!validCount} onClick={start}>{game ? 'New round' : 'Start'}</button>
      </div>
    </section>
    {fullscreenSetting}
    {boardMode === 'fixed' && <label className="fullscreen-setting">
      <input type="checkbox" checked={pageRefill} onChange={e => {
        setPageRefill(e.target.checked);
        try { localStorage.setItem('connect-page-refill', String(e.target.checked)); } catch {}
      }} />
      Fill in pages
      <span className="setting-hint">Refill only when the screen is empty</span>
    </label>}
    {(!validCount || requested > set.cards.length) && <p className="hint">{validCount ? `Using all ${set.cards.length} pairs in this set.` : 'Enter a positive whole number.'}</p>}
    </>}

    {game &&
      <section className="board" aria-label="Matching board">
        <div className="play-header">
          <div className="play-left">
            <span className="play-label">Match</span>
            <MuteButton muted={muted} onClick={toggleMute} compact />
          </div>
          <div className="progress" role="status" aria-live="polite">{game.completed} / {game.total}</div>
          <button className="exit-button" aria-label="Exit round and show settings" title="Exit round" onClick={exit}>×</button>
        </div>
        {done ? <div className="complete"><h2>All matched.</h2><button className="primary" onClick={start}>Play again</button></div> :
          <div className="tile-grid" style={game.fixed ? {
            '--fixed-rows': layout.rows,
            '--fixed-gap': `${layout.gap}px`,
            '--tile-height': `${layout.tileHeight}px`,
            gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
          } : undefined}>
            <span className="sr-only" role="status" aria-live="polite">{feedback ? feedback.correct ? 'Correct match' : 'Not a match. Try again.' : ''}</span>
            {game.tiles.map((tile, index) => {
              if (!tile) return <div className="tile-placeholder" key={`empty-${index}`} aria-hidden="true" />;
              const matched = game.matched.includes(tile.id);
              const state = feedback?.ids.includes(tile.id)
                ? feedback.correct ? 'correct' : 'wrong'
                : selected?.id === tile.id ? 'selected' : '';
              const canSpeak = !!audioMap[normalizeAudioText(tile.text)];
              return <button key={tile.id}
                className={`tile ${state} ${matched ? 'matched' : ''} ${tile.text.length > 75 ? 'long-text' : ''}`}
                onClick={() => choose(tile)}
                disabled={matched || !!feedback}
                aria-hidden={matched || undefined}
                aria-pressed={selected?.id === tile.id}
                aria-label={matched ? 'Matched pair' : canSpeak ? `${tile.text}, click to hear pronunciation` : tile.text}>
                <span className="tile-text">{tile.text}</span>
                {canSpeak && !matched && <span className="speak-icon" aria-hidden="true"><Volume2 size={14} /></span>}
              </button>;
            })}
          </div>}
      </section>}
    {notice && <p className="hint" role="status">{notice}</p>}
    {importOpen && <ImportModal onClose={() => setImportOpen(false)} onImport={importSets} />}
  </main>;
}

function MuteButton({ muted, onClick, compact = false }) {
  return <button
    className={`mute-button ${muted ? 'off' : ''} ${compact ? 'compact' : ''}`}
    onClick={onClick}
    aria-pressed={!muted}
    aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
    title={muted ? 'Turn sound on' : 'Turn sound off'}>
    {muted ? <VolumeX size={compact ? 16 : 17} /> : <Volume2 size={compact ? 16 : 17} />}
    {!compact && <span>{muted ? 'Sound off' : 'Sound on'}</span>}
  </button>;
}

function ImportModal({ onClose, onImport }) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [files, setFiles] = useState([]);
  const [reading, setReading] = useState(false);
  const input = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    input.current?.focus();
    return () => previous?.focus();
  }, []);

  async function fileChange(e) {
    const chosen = [...(e.target.files || [])];
    if (!chosen.length) { setFiles([]); return; }
    setReading(true);
    try {
      const parsed = await Promise.all(chosen.map(async file => {
        try { return { name: file.name.replace(/\.[^.]+$/, ''), cards: parseCards(await file.text()) }; }
        catch (e) { throw new Error(`${file.name}: ${e.message}`); }
      }));
      setFiles(parsed);
      setError('');
    } catch (e) { setFiles([]); setError(e.message); }
    finally { setReading(false); }
  }
  function submit(e) {
    e.preventDefault();
    if (reading) return;
    try {
      const incoming = [...files];
      if (text.trim()) incoming.push({ name: name.trim() || 'My vocabulary', cards: parseCards(text) });
      if (!incoming.length) throw new Error('Choose files or paste vocabulary first.');
      onImport(incoming);
    }
    catch (e) { setError(e.message); }
  }
  return <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <dialog open aria-modal="true" className="modal" aria-labelledby="import-title" onKeyDown={e => {
      if (e.key !== 'Tab') return;
      const focusable = [...e.currentTarget.querySelectorAll('button, input, textarea')];
      const first = focusable[0], last = focusable.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }}>
      <div className="modal-header"><h2 id="import-title">Import set</h2><button className="text-button" onClick={onClose}>Cancel</button></div>
      <form onSubmit={submit}>
        <label>Set name<input ref={input} value={name} onChange={e => setName(e.target.value)} placeholder="My vocabulary" /></label>
        <label className="file-label">CSV or text files<input type="file" multiple accept=".csv,.txt,.tsv" onChange={fileChange} /></label>
        {files.length > 0 && <p className="hint">{files.map(f => `${f.name} (${f.cards.length} pairs)`).join(' · ')}</p>}
        <label>Or paste vocabulary<textarea value={text} onChange={e => setText(e.target.value)} placeholder={'sure;авжеж\npharmacy;аптека'} rows="7" /></label>
        <p className="hint">One pair per line, separated by a semicolon or tab.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={reading}>{reading ? 'Reading…' : 'Add to library'}</button>
      </form>
    </dialog>
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
