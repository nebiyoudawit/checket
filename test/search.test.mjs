import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex, search } from '../lib/search.mjs';

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const index = buildIndex(read('companies'), read('taxpayers').companies);
const first = (q) => search(index, q)[0]?.item.id;

test('finds a company in English, Amharic and by short name', () => {
  assert.equal(first('Habesha'), 'habesha-breweries');
  assert.equal(first('ሐበሻ ቢራ'), 'habesha-breweries');
  assert.equal(first('Legadembi'), 'midroc-gold-mine');
  assert.equal(first('ሚድሮክ ወርቅ'), 'midroc-gold-mine');
});
test('same-sounding Amharic letters match', () => {
  for (const q of ['ሀበሻ ቢራ', 'ሃበሻ ቢራ', 'ኀበሻ ቢራ']) assert.equal(first(q), 'habesha-breweries', q);
});
test('forgives a small spelling mistake', () => {
  assert.equal(first('Dangotte'), 'dangote-cement-ethiopia');
  assert.equal(first('Mesebo'), 'messebo-cement');
});
test('keeps similarly named companies apart', () => {
  const names = search(index, 'MIDROC').map((r) => r.item.name);
  assert.ok(names.includes('MIDROC Gold Mine PLC') && names.some((n) => n.startsWith('MIDROC CONSTRUCTION')));
});
test('listed companies are found, nonsense and empty input are not', () => {
  assert.equal(search(index, 'ethio telecom')[0].kind, 'listed');
  for (const q of ['', '   ', '???', 'zzqxv', '<script>']) assert.deepEqual(search(index, q), [], q);
});

test('typing only "Dashen" offers the bank and the brewery', () => {
  const ids = search(index, 'Dashen').map((r) => r.item.id);
  assert.ok(ids.includes('dashen-bank') && ids.includes('dashen-brewery'));
});
