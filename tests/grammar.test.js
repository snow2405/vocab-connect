import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, grammarFromHash, grammarHash, grammarTarget, maps, patterns } from '../src/grammar.js';

const cells = (view, person) => maps.find(m => m.id === view).rows.find(r => r.id === person).cells;
const forms = (view, person) => cells(view, person).map(cell => cell.form);

test('each reference row covers all seven cases with examples', () => {
  assert.deepEqual(cases.map(c => c.id), ['nom','gen','dat','acc','ins','loc','voc']);
  for (const map of maps) {
    assert.equal(new Set(map.rows.map(r => r.id)).size, map.rows.length);
    for (const row of map.rows) {
      assert.equal(row.cells.length, 7);
      for (const cell of row.cells) {
        assert.ok(cell.form);
        assert.ok(cell.examples.length);
        assert.doesNotMatch(JSON.stringify(cell), /undefined|null/);
      }
    }
  }
});

test('personal pronouns distinguish prepositional forms, not a new case', () => {
  assert.deepEqual(forms('personal', 'she'), ['вона','її','їй','її','нею','ній','—']);
  assert.deepEqual(forms('personal', 'self'), ['—','себе','собі','себе','собою','собі','—']);
  for (const [id, after] of Object.entries({ he:'нього', she:'неї', it:'нього', they:'них' })) {
    const [,gen,dat,acc,ins] = cells('personal', id);
    assert.equal(gen.alt, after);
    assert.equal(acc.alt, after);
    assert.equal(acc.note, `про ${after}`);
    assert.doesNotMatch(dat.form, /^н/);
    assert.match(ins.form, /^н/);
  }
});

test('agreement depends on the noun, not the owner', () => {
  assert.deepEqual(forms('ma','you'), ['твій','твого','твоєму','твого','твоїм','твоєму','твій']);
  assert.deepEqual(forms('f','they'), ['їхня','їхньої','їхній','їхню','їхньою','їхній','їхня']);
  assert.deepEqual(['ma','mi','f','n','pa','pi'].map(id => forms(id,'you')[3]), ['твого','твій','твою','твоє','твоїх','твої']);
  for (const [id] of patterns) {
    for (const [owner, form] of Object.entries({ he:'його', she:'її', 'their-fixed':'їх' })) {
      assert.deepEqual(forms(id, owner), Array(7).fill(form));
    }
  }
  assert.equal(cells('ma','i')[6].examples[0], 'мій брате!');
  assert.equal(cells('ma','you')[5].alt, 'твоїм');
});

test('grammar links round-trip and never guess between ambiguous references', () => {
  for (const map of maps) for (const row of map.rows) for (const column of cases.keys()) {
    const target = { map, row, column };
    assert.deepEqual(grammarFromHash(grammarHash(target)), target);
  }
  assert.equal(grammarTarget('фото', 'nom'), undefined);
  assert.equal(grammarTarget('його', 'acc'), undefined);
  assert.equal(grammarTarget('брату', 'dat').row.label, 'брат');
  assert.equal(grammarFromHash('#grammar/invalid/invalid/nom'), undefined);
});
