import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { sortKey, whenOf } from './dates.mjs';

const DIR = join(process.cwd(), 'data', 'profiles');

export const profiles = readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(DIR, f), 'utf8')))
  .sort((a, b) => a.name_en.localeCompare(b.name_en));

export const getProfile = (id) => profiles.find((p) => p.id === id);

/** Facts of one numbered section, e.g. section(profile, 3) is ownership. */
export const section = (p, n) => p.facts.filter((f) => f.section.startsWith(`${n} `));

export const field = (p, key) => p.common.find((c) => c.key === key);

/** What happened lately: the timeline, with any newer "Latest news" that isn't in it yet, newest first. */
export function newsOf(p) {
  const timeline = section(p, 7), isNew = (i) => !timeline.some((f) => f.field === i.label || f.value === i.value);
  const extra = (field(p, 'latest_news')?.items ?? []).filter(isNew).map((i) => ({ field: i.label, value: i.value, sources: i.sources }));
  return [...extra, ...timeline].sort((a, b) => sortKey(whenOf(b)) - sortKey(whenOf(a)));
}

/** Job adverts that were still open on the day we read them. */
export const openJobs = (p) => section(p, 8).filter((f) => /\bopen until\b/i.test(f.value));

/** Every page used in a profile, with how many facts it supports. */
export function sourcesOf(p) {
  const seen = new Map();
  const add = (s) => {
    const row = seen.get(s.url) ?? { ...s, count: 0 };
    row.count += 1;
    seen.set(s.url, row);
  };
  p.facts.forEach((f) => new Map(f.sources.map((s) => [s.url, s])).forEach(add));
  p.conflicts.forEach((c) => c.versions.forEach((v) => add(v.source)));
  return [...seen.values()].sort((a, b) => b.count - a.count);
}

// Parent groups and owners. The proof for each link is one of the profile's own facts.
export const GROUPS = [
  { name: 'MIDROC', members: ['midroc-gold-mine', 'derba-midroc-cement', 'moha-soft-drinks', 'horizon-addis-tyre'] },
  { name: 'Dangote Industries', members: ['dangote-cement-ethiopia'] },
  { name: 'Royal Swinkels', members: ['habesha-breweries'] },
  { name: 'Inchcape', members: ['moenco'] },
  { name: 'EFFORT', members: ['messebo-cement'] },
  { name: 'Heineken', members: ['heineken-ethiopia'] },
  { name: 'Coca-Cola Beverages Africa', by: 'owner', members: ['east-africa-bottling'] },
  { name: 'West China Cement', members: ['lemi-national-cement', 'national-cement'] },
  { name: 'Government of Ethiopia', by: 'owner', members: ['ethiopian-airlines', 'ethiopian-shipping-and-logistics'] },
  { name: 'Safaricom, Kenya', members: ['safaricom-ethiopia'] },
];
/** The fact that links a company to its group. For the government, that is the "Owner" fact. */
export const linkOf = (group, id) => field(getProfile(id), group.by ?? 'group').items[0];
export const groupOf = (id) => GROUPS.find((g) => g.members.includes(id));

export const SHORT = {
  'dangote-cement-ethiopia': 'Dangote Cement', 'derba-midroc-cement': 'Derba MIDROC Cement', 'messebo-cement': 'Messebo Cement',
  'midroc-gold-mine': 'MIDROC Gold Mine', 'moha-soft-drinks': 'MOHA Soft Drinks', 'dashen-brewery': 'Dashen Brewery',
  'habesha-breweries': 'Habesha Breweries', moenco: 'MOENCO', 'tracon-trading': 'Tracon Trading', 'horizon-addis-tyre': 'Horizon Addis Tyre',
  'heineken-ethiopia': 'Heineken Ethiopia', 'east-africa-bottling': 'East Africa Bottling', 'ethiopian-airlines': 'Ethiopian Airlines', 'lemi-national-cement': 'Lemi National Cement',
  'national-cement': 'National Cement', 'ethiopian-shipping-and-logistics': 'Ethiopian Shipping and Logistics', 'awash-bank': 'Awash Bank',
  'dashen-bank': 'Dashen Bank', 'zemen-bank': 'Zemen Bank', 'safaricom-ethiopia': 'Safaricom Ethiopia',
};

/** Companies whose own board list we found, with the names on it. */
export const boards = profiles.flatMap((p) => {
  const item = field(p, 'board').items.find((i) => i.label === 'Board');
  if (!item) return [];
  const names = item.value.replace(/\([^)]*\)/g, '').split(/,| and /).map((n) => n.trim()).filter(Boolean);
  return [{ id: p.id, names, sources: item.sources }];
});

/** Names that are on more than one board. The first two names have to match, because the third is often left out. */
export const sharedNames = (lists) => {
  const key = (n) => n.toLowerCase().replace(/^dr\.? /, '').split(/\s+/).slice(0, 2).join(' '), seen = new Map();
  lists.forEach((b) => b.names.forEach((n) => seen.set(key(n), [...(seen.get(key(n)) ?? []), { id: b.id, name: n }])));
  return [...seen.values()].filter((v) => new Set(v.map((x) => x.id)).size > 1);
};
