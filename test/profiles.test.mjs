import test from 'node:test';
import assert from 'node:assert/strict';
import { sortKey } from '../lib/dates.mjs';
import { newsOf, profiles } from '../lib/profiles.mjs';

test('every company shows its newest news first, each item once and with a source', () => {
  for (const p of profiles) {
    const news = newsOf(p), keys = news.map((n) => sortKey(n.field));
    assert.deepEqual(keys, [...keys].sort((a, b) => b - a), p.id);
    assert.equal(new Set(news.map((n) => n.value)).size, news.length, p.id);
    assert.ok(news.every((n) => n.sources.length > 0), p.id);
  }
});
