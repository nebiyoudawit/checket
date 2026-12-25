import { normalise } from '../search.mjs';

/**
 * Sites we never use as a source: ones that need a login, contact databases about private people,
 * machine-written summaries, forums and beer ratings, and headcounts that are only estimates.
 */
export const LEFT_OUT = [
  'facebook.com', 'linkedin.com', 'instagram.com', 'x.com', 'twitter.com', 'tiktok.com', 'pinterest.com',
  'equilar.com', 'rocketreach.co', 'zoominfo.com', 'apollo.io', 'signalhire.com', 'contactout.com', 'aeroleads.com', 'lusha.com', 'theorg.com',
  'exa.ai',
  'collegesidekick.com', 'coursehero.com', 'studocu.com', 'scribd.com',
  'drugs-forum.com', 'pintplease.com', 'untappd.com', 'reveliolabs.com',
];
export const leftOut = (host) => LEFT_OUT.some((d) => host === d || host.endsWith(`.${d}`));

/** Pages that say themselves that an AI wrote them. */
export const machineWritten = (title) => /\bgen-?ai\b|\bai[- ]generated\b/i.test(title ?? '');

/** Removes phone numbers and email addresses, so they never reach the AI or the page. */
export function removeContacts(text) {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email removed]')
    .replace(/(?:\+|00)251[\s\-().]*\d(?:[\s\-().]*\d){7,9}/g, '[phone removed]')
    .replace(/(?<![\d.,])0[179](?:[\s\-.]?\d){8}(?!\d)/g, '[phone removed]');
}

/** Letters and digits only, so line breaks, quote marks and link symbols don't break a match. */
export const squash = (text) => normalise(text.replace(/\]\([^)]*\)/g, ']').replace(/(\d),(?=\d{3})/g, '$1')).replace(/ /g, '');

const numbers = (text) => (text.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

const GENERIC = new Set(['ethiopia', 'ethiopian', 'company', 'the', 'and', 'of', 'group', 'manufacturing', 'industry', 'industries', 'factory', 'trading', 'enterprise', 'private', 'limited', 'share', 'plc', 'com', 'business', 'general', 'international']);

/** The words that make this name different from others: "Raya Brewery S.C." → ["raya", "brewery"]. */
export function keyWords(name) {
  const words = normalise(name).split(' ').filter((w) => w.length > 1);
  const special = words.filter((w) => !GENERIC.has(w));
  return special.length ? special : words;
}

/** Whether a text names the company under any of its names. */
export function mentions(text, names) {
  const plain = ` ${normalise(text)} `;
  return names.some((n) => {
    const words = keyWords(n);
    return words.length > 0 && words.every((w) => plain.includes(` ${w}`));
  });
}

// Words that usually stand next to the main details, in English and Amharic.
const TELLING = [/\bown(?:s|ed|er|ers|ership)\b|sharehold|subsidiary|stake|acqui|ባለቤት|ባለአክሲዮን/i, /\bfounded|established|since (?:19|20)\d\d|incorporated|inaugurat|ተመሠረተ|የተመሰረተ|ተቋቋመ/i, /\bceo\b|chief executive|general manager|managing director|ሥራ አስኪያጅ|ስራ አስኪያጅ|ሥራ አስፈፃሚ/i, /head ?office|headquarter|located in|sub-?city|ዋና መሥሪያ ቤት|ዋና መስሪያ ቤት/i, /employe|staff|workers|ሠራተኞች|ሰራተኞች/i, /revenue|turnover|profit|birr|capacity|market share/i];

/** Long pages are cut down to the parts most likely to hold the facts, kept in their own order. */
export function relevantPart(text, names, limit = 6000) {
  if (text.length <= limit) return text;
  const parts = text.split(/\n+|(?<=[.!?።])\s+(?=\S)/).filter((p) => p.trim()).map((p) => p.slice(0, 900));
  const own = parts.map((p) => (mentions(p, names) ? 1.5 : 0) + TELLING.filter((r) => r.test(p)).length);
  const score = parts.map((_, i) => own[i] + Math.max(own[i - 1] ?? 0, own[i + 1] ?? 0) * 0.4 + (i < 3 ? 3 : 0));
  const keep = new Set();
  let size = 0;
  for (const i of parts.keys().toArray().sort((a, b) => score[b] - score[a] || a - b)) {
    if (size + parts[i].length > limit) continue;
    keep.add(i); size += parts[i].length + 1;
  }
  return parts.filter((_, i) => keep.has(i)).join('\n');
}

/** An AI once gave the chief executive's name as the company's Amharic name, so the two spellings must share a word. */
function sameAmharic(value, names) {
  if (!/[\u1200-\u137f]/.test(value)) return false;
  const known = names.filter((n) => /[\u1200-\u137f]/.test(n)).flatMap((n) => normalise(n).split(' ')).filter((w) => w.length > 1);
  return !known.length || normalise(value).split(' ').some((w) => known.some((k) => k.slice(0, 3) === w.slice(0, 3)));
}

/**
 * The check done by ordinary code, before a second AI call looks at the meaning.
 * Returns null when the fact passes, or the reason it was dropped.
 */
export function whyDrop(fact, page, names) {
  if (!page) return 'it named a page we never read';
  const quote = squash(fact.quote);
  if (quote.length < (fact.key === 'name_am' ? 4 : 8)) return 'its proof was too short';
  if (!squash(page.text).includes(quote)) return 'its proof is not on the page';
  if (fact.key === 'owner' && /^(the )?(conversion|transfer|transformation|sale|privati[sz]ation|establishment)\b/i.test(fact.value.trim())) return 'it tells of an event, not who the owner is';
  if (fact.key === 'top_leader' && /\b(commercial|marketing|sales|finance|financial|technical|human|hr|deputy|vice|assistant|area|branch|plant|project|former|ex)\b/i.test(fact.label)) return 'it is not the top leader';
  if (fact.key === 'top_leader' && /\b(chair|chairman|chairwoman|chairperson)\b/i.test(fact.label) && !/\b(executive|ceo|managing|general manager)\b/i.test(fact.label)) return 'it is the board\u2019s chair, not who runs the company';
  const inQuote = new Set(numbers(fact.quote));
  if (numbers(fact.value).some((n) => !inQuote.has(n))) return 'a number in it is not in the proof';
  if (fact.key === 'name_am' && !sameAmharic(fact.value, names)) return 'it is not the company\u2019s name in Amharic';
  // A job board once listed another employer's advert on a company's page.
  if (fact.key === 'latest_hiring' && !mentions(`${page.title} ${fact.quote}`, names)) return 'the job advert does not name this company';
  return null;
}

/**
 * A page's date. Some sites print today's date at the top of old articles,
 * so a date from the last two days is not trusted and the page counts as undated.
 * A date written in the web address, such as /2020/10/07/, beats a later one from the search service.
 */
export function trustedDate(raw, now = new Date(), url = '') {
  const written = url.match(/\/((?:19|20)\d\d)\/(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])(?=\/|$)/);
  if (written) {
    const day = `${written[1]}-${written[2].padStart(2, '0')}-${written[3].padStart(2, '0')}`;
    if (new Date(day) <= now) return day;
  }
  const d = raw ? new Date(raw) : null;
  if (!d || Number.isNaN(d.getTime()) || d.getFullYear() < 1995) return null;
  return now - d < 2 * 864e5 ? null : d.toISOString().slice(0, 10);
}

const LEGAL = [[/^(share company|s\.? ?c\.?(?![a-z]))/i, 'Share company'], [/^(private limited company|plc\b|p\.l\.c)/i, 'Private limited company']];
/** The legal form when it is written straight after the company's name, such as "Zanta Cement Share Company". */
export function legalForm(text, names) {
  for (const n of names.filter((x) => /[a-z]{3}/i.test(x))) {
    const words = n.replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).join('[\\s-]+');
    for (const m of text.matchAll(new RegExp(`\\b${words}[\\s,(-]+`, 'gi'))) {
      const form = LEGAL.find(([r]) => r.test(text.slice(m.index + m[0].length)));
      if (form) return form[1];
    }
  }
  return null;
}
