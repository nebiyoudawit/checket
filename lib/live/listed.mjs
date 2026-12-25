import taxpayers from '../../data/taxpayers.json' with { type: 'json' };
import companies from '../../data/companies.json' with { type: 'json' };
import { keyWords } from './text.mjs';
import { normalise } from '../search.mjs';

export const award = { title: 'Ministry of Revenues newspaper, issue 190', url: taxpayers.source, published: taxpayers.published, read_on: '2026-12-24', type: 'government' };

// Companies we have a full page for left the public list, but their award still counts in a live check.
const AWARDED = [...taxpayers.companies, ...(taxpayers.researched ?? [])];

/** Finds the exact company on the award list, and similar names that must be kept apart from it. */
export function onTheList(name) {
  const wanted = normalise(name), words = keyWords(name);
  const listed = AWARDED.find((c) => normalise(c.name) === wanted)
    ?? (() => {
      const same = AWARDED.filter((c) => { const k = keyWords(c.name); return k.length === words.length && k.every((w) => words.includes(w)); });
      return same.length === 1 ? same[0] : undefined;
    })();
  const stem = (n) => keyWords(n).map((w) => w.slice(0, 5)).sort().join(' '), mine = stem(name); // "Brewery" and "Breweries" are the same company
  const others = [...AWARDED.filter((c) => c !== listed), ...companies]
    .map((c) => c.name)
    .filter((n) => normalise(n) !== wanted && stem(n) !== mine && keyWords(n).some((w) => w.length > 3 && words.includes(w)))
    .sort((a, b) => Number(keyWords(b).includes(words[0])) - Number(keyWords(a).includes(words[0])))
    .slice(0, 8);
  return { listed: listed ?? null, others };
}
