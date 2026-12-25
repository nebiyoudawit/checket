import test from 'node:test';
import assert from 'node:assert/strict';
import { sortKey, whenOf } from '../lib/dates.mjs';
import { readFileSync } from 'node:fs';
import { GROUPS, SHORT, boards, getProfile, linkOf, newsOf, profiles, sharedNames } from '../lib/profiles.mjs';

test('every company shows its newest news first, each item once and with a source', () => {
  for (const p of profiles) {
    const news = newsOf(p), keys = news.map((n) => sortKey(whenOf(n)));
    assert.deepEqual(keys, [...keys].sort((a, b) => b - a), p.id);
    assert.ok(keys.every(Boolean), `${p.id} has undated news`);
    assert.equal(new Set(news.map((n) => n.value)).size, news.length, p.id);
    assert.ok(news.every((n) => n.sources.length > 0), p.id);
  }
});

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));

test('the company list matches the profiles, and nobody is on both lists', () => {
  const cards = read('companies'), waiting = read('taxpayers').companies;
  assert.deepEqual(cards.map((c) => c.id).sort(), profiles.map((p) => p.id).sort());
  for (const p of profiles) {
    const card = cards.find((c) => c.id === p.id);
    assert.equal(card.facts, p.facts.length, p.id);
    assert.ok(SHORT[p.id], `${p.id} has no short name`);
    assert.ok(readFileSync(new URL(`../public${card.logo}`, import.meta.url)).length > 0, p.id);
    assert.ok(!waiting.some((w) => w.no === p.tax_list_no), `${p.id} is still on the award list`);
    assert.equal(p.common.length, 20, p.id);
    assert.ok(p.facts.every((f) => f.sources.length > 0 && f.sources.every((s) => s.url && (s.published || s.read_on))), p.id);
  }
  for (const g of GROUPS) for (const id of g.members) assert.ok(linkOf(g, id)?.sources.length, `${g.name}: ${id}`);
});

test('board lists are split into names, and a shared name is noticed', () => {
  assert.deepEqual(boards.find((b) => b.id === 'habesha-breweries').names, ['Constantijn Swinkels', 'Peter-Jan Swinkels', 'Peter Linssen']);
  assert.deepEqual(Object.fromEntries(boards.map((b) => [b.id, b.names.length])), { 'awash-bank': 11, 'dashen-bank': 9, 'ethiopian-shipping-and-logistics': 8, 'habesha-breweries': 3, 'zemen-bank': 9 });
  assert.deepEqual(sharedNames(boards), []);
  assert.equal(sharedNames([{ id: 'a', names: ['Dr Abebe Kebede Alemu'] }, { id: 'b', names: ['Abebe Kebede'] }]).length, 1);
  // The owners page points out these two names.
  assert.ok(boards.find((b) => b.id === 'zemen-bank').names.includes('Ermias Eshetu Geletew'));
  assert.match(getProfile('safaricom-ethiopia').common.find((c) => c.key === 'board').items[0].value, /^Ermias Eshetu,/);
});
