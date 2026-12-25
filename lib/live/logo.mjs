import { normalise } from '../search.mjs';
import { keyWords, leftOut } from './text.mjs';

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

/** Does this web address carry the company's own name? "awashwines.com" does for "Awash Wine"; a job board does not. */
export function ownSite(host, names) {
  const label = host.replace(/^www\./, '').split('.').slice(0, -1).join('').replace(/[^a-z0-9]/g, '');
  return names.some((n) => {
    const words = keyWords(n).filter((w) => /^[a-z0-9]+$/.test(w));
    if (!words.length) return false;
    const letters = normalise(n).split(' ').map((w) => w[0]).join('');
    return words.every((w) => label.includes(w.slice(0, 5))) || (letters.length > 2 && label === letters);
  });
}

const attr = (tag, name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(2).find((v) => v !== undefined)?.replace(/&amp;/g, '&') ?? '';

/** Picture addresses on a home page that look like the logo, best first. */
export function logoLinks(html, base) {
  const found = [];
  const add = (score, link) => { const u = link && !link.startsWith('data:') && publicUrl(link, base); if (u) found.push([score, u.href]); };
  for (const [, json] of html.matchAll(/"logo"\s*:\s*(\{[^{}]*\}|"[^"]+")/g)) add(9, json.match(/"(?:url|contentUrl)"\s*:\s*"([^"]+)"/)?.[1]?.replace(/\\\//g, '/') ?? (json.startsWith('"') ? json.slice(1, -1).replace(/\\\//g, '/') : ''));
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
  imgs.forEach(({ 0: tag, index }, n) => {
    const src = attr(tag, 'data-src') || attr(tag, 'data-lazy-src') || attr(tag, 'src') || attr(tag, 'srcset').split(/[\s,]/)[0];
    const near = html.slice(Math.max(0, index - 300), index), says = /logo/i;
    let score = 0;
    if (says.test(`${attr(tag, 'class')} ${attr(tag, 'id')} ${attr(tag, 'alt')}`)) score += 6;
    if (says.test(src)) score += 5;
    if (says.test(near)) score += 3;
    if (/partner|client|sponsor|footer|payment|award|certif/i.test(`${tag} ${near}`)) score -= 5;
    if (score > 2) add(score + (n < 4 ? 2 : 0), src);
  });
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const rel = attr(tag, 'rel').toLowerCase();
    if (rel.includes('apple-touch-icon')) add(2.5, attr(tag, 'href'));
    else if (/\bicon\b/.test(rel)) add(attr(tag, 'type').includes('svg') || /192|180|270|512/.test(`${attr(tag, 'sizes')} ${attr(tag, 'href')}`) ? 2 : 1, attr(tag, 'href'));
  }
  return [...new Set(found.sort((a, b) => b[0] - a[0]).map((f) => f[1]))];
}

/** The logo from the company's own home page, with the page it came from. Null when there is none we can use. */
export async function findLogo(site, signal, spare = []) {
  let home = null, links = [];
  try {
    home = await open(site, signal);
    if (home) links = logoLinks((await home.res.text()).slice(0, 1_500_000), home.url);
  } catch { /* some sites refuse; the spare pictures below may still work */ }
  for (const link of [...links, ...spare].slice(0, 6)) {
    try {
      const image = await open(link, signal), type = image?.res.headers.get('content-type')?.split(';')[0] ?? '';
      if (!/^image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon|avif)$/.test(type)) continue;
      const bytes = Buffer.from(await image.res.arrayBuffer());
      if (bytes.length < 100 || bytes.length > MAX_IMAGE) continue;
      return { image: `data:${type};base64,${bytes.toString('base64')}`, page: home?.url ?? site };
    } catch { if (signal?.aborted) break; }
  }
  return null;
}

/** Picks the company's own site from pages we found, or from a suggested address whose page names the company. */
export function siteOf(pages, names, suggested = '') {
  const host = publicUrl(/^https?:/.test(suggested) ? suggested : `https://${suggested}`)?.hostname.replace(/^www\./, '');
  const own = pages.find((p) => ownSite(new URL(p.url).hostname, names)) ?? pages.find((p) => host && new URL(p.url).hostname.replace(/^www\./, '') === host);
  if (own) return new URL('/', own.url).href;
  return host && !leftOut(host) && ownSite(host, names) ? `https://${host}/` : null;
}
