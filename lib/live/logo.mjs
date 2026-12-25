import { normalise } from '../search.mjs';
import { keyWords, leftOut, mentions } from './text.mjs';

const MAX_IMAGE = 400_000;

/** Only ordinary public web addresses may be opened from our server. */
export function publicUrl(value, base) {
  try {
    const u = new URL(value, base);
    const plain = /^https?:$/.test(u.protocol) && !u.port && !u.username && u.hostname.includes('.') && !/^[\d.]+$/.test(u.hostname) && !u.hostname.includes(':') && !/\.(local|internal|localhost|test)$/.test(u.hostname);
    return plain ? u : null;
  } catch { return null; }
}

async function open(url, signal) {
  let at = publicUrl(url);
  for (let hop = 0; at && hop < 4; hop++) {
    const res = await fetch(at, { redirect: 'manual', signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; CheckET)', accept: 'text/html,image/*;q=0.9,*/*;q=0.5' } });
    if (res.status < 300 || res.status > 399) return res.ok ? { res, url: at.href } : null;
    at = publicUrl(res.headers.get('location') ?? '', at);
  }
  return null;
}

/** Does this web address carry the company's own name? "awashwines.com" does for "Awash Wine"; a job board does not.
 * With `vouched`, a page already named this as the company's site, so one telling word is enough. */
export function ownSite(host, names, vouched = false) {
  const label = host.replace(/^www\./, '').replace(/\.(com|org|net|gov|edu)\.et$/, '.et').split('.').slice(0, -1).join('').replace(/[^a-z0-9]/g, '');
  return names.some((n) => {
    const words = keyWords(n).filter((w) => /^[a-z0-9]+$/.test(w));
    if (!words.length) return false;
    const letters = normalise(n).split(' ').map((w) => w[0]).join('');
    if (vouched && words.some((w) => w.length > 3 && label.includes(w.slice(0, 5)))) return true;
    return words.every((w) => label.includes(w.slice(0, 5))) || (letters.length > 2 && label === letters);
  });
}

const attr = (tag, name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(2).find((v) => v !== undefined)?.replace(/&amp;/g, '&') ?? '';

const OTHERS = /partner|client|customer|sponsor|donor|funder|funded|supporter|supported by|member of|affiliat|accredit|footer|payment|award|certif|testimonial/i;
const NOT_A_LOGO = /coming.?soon|under.?construction|placeholder|default|dummy|demo|spinner|loading/i;
const HEAD = /custom-logo|site-logo|site-brand|navbar-brand|header-logo|logo-header|main-logo/i;

/** Does the picture's own name or description carry the company's name or initials? */
const named = (words, names) => { const plain = decodeURIComponent(words.replace(/%(?![\da-f]{2})/gi, '')).replace(/[_\-./]+/g, ' '); return mentions(plain, names) || ownSite(`${plain.replace(/\b(logo|png|jpe?g|svg|webp|new|final|white|black|color|colour|\d+)\b/gi, '').replace(/\s+/g, '')}.x`, names); };

/**
 * Pictures on a home page that could be its logo, best first: { url, sure, named }.
 * `sure` means it stands where a site puts its own logo; a picture that only has "logo" in its name may be a donor's.
 */
export function logoLinks(html, base, names = []) {
  const found = [];
  const add = (score, link, sure, words = '') => {
    const u = link && !link.startsWith('data:') && publicUrl(link, base);
    if (!u || NOT_A_LOGO.test(u.pathname)) return;
    const own = names.length > 0 && named(`${words} ${u.pathname.split('/').at(-1)}`, names);
    if (sure || own) found.push({ score: score + (own ? 4 : 0), url: u.href, sure, named: own });
  };
  for (const [, json] of html.matchAll(/"logo"\s*:\s*(\{[^{}]*\}|"[^"]+")/g)) add(9, json.match(/"(?:url|contentUrl)"\s*:\s*"([^"]+)"/)?.[1]?.replace(/\\\//g, '/') ?? (json.startsWith('"') ? json.slice(1, -1).replace(/\\\//g, '/') : ''), true);
  const heads = [...html.matchAll(/<(header|nav)\b[\s\S]*?<\/\1>/gi)].map((m) => [m.index, m.index + m[0].length]);
  const home = new RegExp(`<a\\b[^>]*href=["']?(?:/|\\./|index\\.\\w+|https?://(?:www\\.)?${host(base).replace(/\./g, '\\.')}/?)["'\\s>][^<]*(?:<(?!/a)[^<]*)*$`, 'i');
  for (const { 0: tag, index } of html.matchAll(/<img\b[^>]*>/gi)) {
    const src = attr(tag, 'data-src') || attr(tag, 'data-lazy-src') || attr(tag, 'src') || attr(tag, 'srcset').split(/[\s,]/)[0];
    const near = html.slice(Math.max(0, index - 300), index), says = `${attr(tag, 'class')} ${attr(tag, 'id')} ${attr(tag, 'alt')}`;
    const inHead = heads.some(([from, to]) => index > from && index < to), linksHome = home.test(near);
    let score = 0;
    if (/logo|brand/i.test(says)) score += 6;
    if (/logo/i.test(src)) score += 5;
    if (/logo|brand/i.test(near)) score += 3;
    if (inHead) score += 4;
    if (OTHERS.test(`${tag} ${near}`)) score -= 9;
    if (score > 2) add(score, src, inHead || linksHome || HEAD.test(`${says} ${near}`), attr(tag, 'alt'));
  }
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const rel = attr(tag, 'rel').toLowerCase();
    if (rel.includes('apple-touch-icon')) add(2.5, attr(tag, 'href'), true);
    else if (/\bicon\b/.test(rel)) add(attr(tag, 'type').includes('svg') || /192|180|270|512/.test(`${attr(tag, 'sizes')} ${attr(tag, 'href')}`) ? 2 : 1, attr(tag, 'href'), true);
  }
  const once = new Set();
  return found.sort((x, y) => y.score - x.score).filter((f) => !once.has(f.url) && once.add(f.url));
}

const host = (site) => new URL(site).hostname.replace(/^www\./, '');
/** Google keeps a copy of every site's own icon, which helps when a site is slow or refuses our server. */
const iconCopy = (site) => `https://www.google.com/s2/favicons?domain=${host(site)}&sz=256`;

async function picture(link, signal) {
  const image = await open(link, signal), type = image?.res.headers.get('content-type')?.split(';')[0] ?? '';
  if (!/^image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon|avif)$/.test(type)) return null;
  const bytes = Buffer.from(await image.res.arrayBuffer());
  return bytes.length < 100 || bytes.length > MAX_IMAGE ? null : `data:${type};base64,${bytes.toString('base64')}`;
}

const SEEN = { type: 'object', required: ['pictures'], properties: { pictures: { type: 'array', items: { type: 'object', required: ['number', 'words', 'kind'], properties: { number: { type: 'integer' }, words: { type: 'string' }, kind: { type: 'string', enum: ['own_logo', 'other_organisation', 'not_a_logo', 'cannot_tell'] } } } } } };
const lookPrompt = (names, count) => `These ${count} pictures, numbered from 1 in the order given, come from the website of the company or organisation called ${names.slice(0, 5).map((n) => JSON.stringify(n)).join(', or ')}. For each one:
- words: every word you can read in it, or an empty string.
- kind: "own_logo" if it is this organisation's logo or that of the group it belongs to; "other_organisation" if it is the logo of a donor, partner, government body, customer, web designer or anyone else; "not_a_logo" for a photo, a banner or words such as "coming soon"; "cannot_tell" if it is a plain symbol without words.
Judge only by what is in the picture. If the words name somebody else, it is "other_organisation".`;
const READABLE = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/;

/**
 * The company's logo, always from its own website, or null. No logo is better than somebody else's: a donor's logo
 * was once shown as the company's own. So a picture must stand where a site puts its own logo or carry the company's
 * name, and then the AI looks at it (`look`). `spare` is a promise of picture links the search service saw there.
 * Some sites refuse our server but open fine for a visitor: a link that carries the company's name is passed on for the browser.
 * An old address can be taken over by someone else: a site that sends us elsewhere, or never names the company
 * (`confirmed` is false when no search result confirmed the address), gives no logo at all.
 */
export async function findLogo(site, signal, { spare = Promise.resolve([]), names = [], confirmed = true, look = null } = {}) {
  let page = site, links = [], opened = false;
  try {
    const home = await open(site, AbortSignal.any([signal, AbortSignal.timeout(7000)]));
    if (home) {
      const now = host(home.url), was = host(site);
      if (now !== was && !now.endsWith(`.${was}`)) return null;
      const html = (await home.res.text()).slice(0, 1_500_000);
      if (!confirmed && !mentions(html, names)) return null;
      opened = true; page = home.url; links = logoLinks(html, home.url, names);
    }
  } catch { /* the site is slow or refuses us */ }
  if (!confirmed && !links.length) return null;
  const seen = (await spare).filter((l) => typeof l === 'string' && /logo/i.test(l) && !OTHERS.test(l) && !NOT_A_LOGO.test(l) && publicUrl(l)?.protocol === 'https:' && named(new URL(l).pathname.split('/').at(-1), names));
  const wanted = [...links.slice(0, 5), ...seen.slice(0, 2).map((url) => ({ url, sure: false, named: true })), { url: iconCopy(site), sure: opened, named: false, icon: true }];
  const got = (await Promise.all(wanted.map(async (w) => ({ ...w, image: await picture(w.url, AbortSignal.any([signal, AbortSignal.timeout(6000)])).catch(() => null) })))).filter((w) => w.image);
  const shown = got.filter((w) => READABLE.test(w.image)).slice(0, 5);
  const answer = look && shown.length ? await look(lookPrompt(names, shown.length), SEEN, signal, true, shown.map((w) => { const [, mimeType, data] = w.image.match(READABLE); return { mimeType, data }; })).catch(() => null) : null;
  const kind = (w) => answer?.pictures?.find?.((x) => x?.number === shown.indexOf(w) + 1)?.kind;
  const fine = got.find((w) => {
    const k = shown.includes(w) ? kind(w) : undefined;
    if (k === 'own_logo') return true;
    if (k === 'cannot_tell') return w.sure || w.named;
    if (k) return false;
    return w.named || (w.sure && w.image.startsWith('data:image/svg')); // nobody could look at it
  });
  if (fine && !fine.icon) return { image: fine.image, page };
  if (seen[0] && !got.some((w) => w.url === seen[0])) return { image: seen[0], backup: fine?.image ?? null, page };
  return fine ? { image: fine.image, page, icon: true } : null;
}

/** Picks the company's own site from pages we found, or from a suggested address whose page names the company. */
export function siteOf(pages, names, suggested = '') {
  const host = publicUrl(/^https?:/.test(suggested) ? suggested : `https://${suggested}`)?.hostname.replace(/^www\./, '');
  const own = pages.find((p) => ownSite(new URL(p.url).hostname, names)) ?? pages.find((p) => host && new URL(p.url).hostname.replace(/^www\./, '') === host);
  if (own) return new URL('/', own.url).href;
  // Directories and news often print the company's web address, which is safer than a suggested one.
  const written = pages.flatMap((p) => (p.text ?? '').toLowerCase().match(/\b(?:[a-z0-9-]+\.)+(?:com\.et|com|et|net|org)\b(?!@)/g) ?? []).map((h) => h.replace(/^www\./, ''))
    .find((h) => !leftOut(h) && publicUrl(`https://${h}`) && ownSite(h, names));
  if (written) return `https://${written}/`;
  return host && !leftOut(host) && ownSite(host, names) ? `https://${host}/` : null;
}
