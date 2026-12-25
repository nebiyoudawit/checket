import { normalise } from '../search.mjs';

/**
 * Sites we never use as a source: ones that need a login, contact databases about private people,
 * and the search service's own machine-written summaries.
 */
export const LEFT_OUT = [
  'facebook.com', 'linkedin.com', 'instagram.com', 'x.com', 'twitter.com', 'tiktok.com', 'pinterest.com',
  'equilar.com', 'rocketreach.co', 'zoominfo.com', 'apollo.io', 'signalhire.com', 'contactout.com', 'lusha.com', 'theorg.com',
  'exa.ai',
];
export const leftOut = (host) => LEFT_OUT.some((d) => host === d || host.endsWith(`.${d}`));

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

/** Long pages are cut down to the parts around the company's name. */
export function relevantPart(text, names, limit = 7000) {
  if (text.length <= limit) return text;
  const parts = text.split(/\n+/);
  const keep = new Set([0, 1]);
  parts.forEach((p, i) => { if (mentions(p, names)) for (let k = i - 1; k <= i + 2; k++) keep.add(k); });
  let out = '';
  for (const i of [...keep].sort((a, b) => a - b)) {
    if (!parts[i]) continue;
    if (out.length + parts[i].length > limit) { out += parts[i].slice(0, limit - out.length); break; }
    out += `${parts[i]}\n`;
  }
  return out;
}

/**
 * The check done by ordinary code, before a second AI call looks at the meaning.
 * Returns null when the fact passes, or the reason it was dropped.
 */
export function whyDrop(fact, page, names) {
  if (!page) return 'it named a page we never read';
  const quote = squash(fact.quote);
  if (quote.length < 8) return 'its proof was too short';
  if (!squash(page.text).includes(quote)) return 'its proof is not on the page';
  const inQuote = new Set(numbers(fact.quote));
  if (numbers(fact.value).some((n) => !inQuote.has(n))) return 'a number in it is not in the proof';
  // A job board once listed another employer's advert on a company's page.
  if (fact.key === 'latest_hiring' && !mentions(`${page.title} ${fact.quote}`, names)) return 'the job advert does not name this company';
  return null;
}

/**
 * A page's date. Some sites print today's date at the top of old articles,
 * so a date from the last two days is not trusted and the page counts as undated.
 */
export function trustedDate(raw, now = new Date()) {
  const d = raw ? new Date(raw) : null;
  if (!d || Number.isNaN(d.getTime()) || d.getFullYear() < 1995) return null;
  return now - d < 2 * 864e5 ? null : d.toISOString().slice(0, 10);
}
