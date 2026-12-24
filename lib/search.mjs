// Amharic has letters that sound the same and are swapped freely in spelling.
// Each pair is [first letter of the row to replace, first letter of the row to keep].
const SAME_SOUND = [['ሐ', 'ሀ'], ['ኀ', 'ሀ'], ['ሠ', 'ሰ'], ['ዐ', 'አ'], ['ፀ', 'ጸ']];

const COMPANY_WORDS = /\b(p\.?\s?l\.?\s?c|s\.?\s?c|share company|private limited company|private limited)\b\.?/g;

export function normalise(text) {
  let out = '';
  for (const ch of text.normalize('NFKC').toLowerCase()) {
    const code = ch.codePointAt(0);
    const row = SAME_SOUND.find(([from]) => code >= from.codePointAt(0) && code < from.codePointAt(0) + 7);
    let mapped = row ? String.fromCodePoint(code - row[0].codePointAt(0) + row[1].codePointAt(0)) : ch;
    // The first and fourth forms of these two rows are also said the same way.
    if (mapped === 'ሃ') mapped = 'ሀ';
    if (mapped === 'ኣ') mapped = 'አ';
    out += mapped;
  }
  return out.replace(COMPANY_WORDS, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function distance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

function wordScore(q, w) {
  if (w === q) return 4;
  if (w.startsWith(q)) return 3;
  const limit = q.length >= 8 ? 2 : q.length >= 4 ? 1 : 0;
  if (limit && distance(q, w, limit) <= limit) return 1.5;
  // A misspelling of a word that is still being typed.
  if (limit && w.length > q.length && distance(q, w.slice(0, q.length), 1) <= 1) return 1;
  return 0;
}

function nameScore(query, name) {
  if (!name) return 0;
  if (name === query) return 100;
  const words = name.split(' ');
  let total = 0;
  for (const q of query.split(' ')) {
    const best = Math.max(...words.map((w) => wordScore(q, w)));
    if (!best) return 0; // every typed word has to match something
    total += best;
  }
  return total + (name.startsWith(query) ? 3 : 0);
}

export function buildIndex(companies, taxpayers) {
  return [
    ...companies.map((c) => ({ kind: 'profile', item: c, names: [c.name, c.nameAm, ...c.aliases].filter(Boolean).map(normalise) })),
    ...taxpayers.map((c) => ({ kind: 'listed', item: c, names: [normalise(c.name)] })),
  ];
}

export function search(index, text, limit = 6) {
  const query = normalise(text.slice(0, 120));
  if (!query) return [];
  return index
    .map((e) => ({ ...e, score: Math.max(...e.names.map((n) => nameScore(query, n))) + (e.kind === 'profile' ? 0.5 : 0) }))
    .filter((e) => e.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
