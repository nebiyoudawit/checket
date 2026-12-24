import test from 'node:test';
import assert from 'node:assert/strict';
import { PICTURES, proof, threads } from '../lib/pictures.mjs';
import { getProfile, profiles } from '../lib/profiles.mjs';

const textOf = (p, names) => names.map((n) => {
  const facts = p.facts.filter((f) => f.field === n), clash = p.conflicts.filter((c) => c.field === n);
  assert.ok(facts.length + clash.length, `${p.id} has no fact called "${n}"`);
  return [n, ...facts.map((f) => f.value), ...clash.flatMap((c) => [...c.versions.map((v) => v.value), c.note])].join(' ');
}).join(' ');
const has = (text, n, where) => assert.ok(new RegExp(`(^|[^\\d.,])${String(n).replace('.', '\\.')}(?![\\d]|[.,]\\d)`).test(text), `${where}: ${n} is not in "${text}"`);
const numbers = (s) => s.match(/\d[\d,.]*\d|\d/g) ?? [];

test('every company has a picture, and every picture has a source', () => {
  for (const p of profiles) {
    const v = PICTURES[p.id];
    assert.ok(v, p.id);
    for (const pic of [v.shares, v.links, v.via, ...v.sizes].filter(Boolean)) assert.ok(proof(p, pic.from).length, `${p.id} ${pic.title}`);
  }
});

test('every figure in a picture is in the facts it draws', () => {
  for (const [id, v] of Object.entries(PICTURES)) {
    const p = getProfile(id);
    for (const s of v.sizes) {
      const text = textOf(p, s.from);
      if (s.rows) s.rows.forEach(([, label]) => numbers(label).forEach((n) => has(text, n, id)));
      if (s.kind === 'share' || s.kind === 'glass') [s.n, s.was, s.upto].filter(Boolean).forEach((n) => has(text, n, id));
      if (s.big) assert.ok(text.toLowerCase().includes(s.big.toLowerCase()), `${id}: ${s.big}`);
    }
    if (v.shares) {
      const text = textOf(p, v.shares.from);
      for (const o of v.shares.owners) {
        if (!o.workedWas) has(text, o.was, id);
        if (!o.worked) has(text, o.now, id);
        numbers(`${o.note ?? ''} ${o.noteWas ?? ''}`).forEach((n) => has(text, n, id));
      }
      numbers(v.shares.story ?? '').forEach((n) => has(text, n, id));
    }
    for (const [name] of v.links?.owners ?? []) assert.ok(textOf(p, v.links.from).includes(name), `${id}: ${name}`);
  }
});

test('figures we worked out ourselves add up to 100%', () => {
  for (const [id, v] of Object.entries(PICTURES)) for (const key of v.shares ? ['was', 'now'] : []) {
    const total = v.shares.owners.reduce((n, o) => n + parseFloat(o[key]), 0);
    assert.ok(Math.abs(total - 100) < 0.02, `${id} ${key}: ${total}`);
  }
});

test('the Habesha buyout moves 17 threads to Royal Swinkels', () => {
  const { before, after } = threads(PICTURES['habesha-breweries'].shares.owners);
  assert.equal(before.length, 100);
  assert.equal(after.filter((g) => g === 0).length, 81);
  assert.deepEqual([...new Set(before.map((b, i) => (b === after[i] ? null : `${b}>${after[i]}`)).filter(Boolean))], ['2>0']);
});
