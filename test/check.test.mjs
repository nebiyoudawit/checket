import test from 'node:test';
import assert from 'node:assert/strict';
import { runCheck, combine } from '../lib/live/check.mjs';
import { onTheList, award } from '../lib/live/listed.mjs';
import { findLogo, logoLinks, ownSite, publicUrl, siteOf } from '../lib/live/logo.mjs';
import { decide, sameWords } from '../lib/live/who.mjs';
import { foundingLines, mentions, provenYear, removeContacts, trustedDate, whyDrop, legalForm } from '../lib/live/text.mjs';

// Invented pages about an invented company, used only to test the checks.
const PAGE = { url: 'https://news.example/zanta', title: 'Zanta Cement grows', score: 1, date: '2026-05-02',
  text: 'Zanta Cement was founded in 2004.\nZanta Cement employs 1,200 people at its plant.\nCall 0911 234 567 or write to hr@zanta.example. Zanta Cement is owned by Abol Group.' };
const JOB = { url: 'https://jobs.example/list', title: 'Jobs today', score: 0.5, text: 'Zanta Cement is one of many firms here.\nAbeba Foods is hiring an accountant until 5 March 2027.' };
const good = [
  { key: 'founded', label: 'Founded', value: '2004', quote: 'Zanta Cement was founded in 2004.', page: 'p1' },
  { key: 'staff', label: 'Staff', value: '1,200 people', quote: 'employs 1,200 people at its plant', page: 'p1' },
];
const allTrue = (prompt) => ({ verdicts: JSON.parse(prompt.slice(prompt.lastIndexOf('\n\n'))).map((f) => ({ id: f.id, proves_it: true, same_company: true })) });
const ai = (facts, judge = allTrue) => async (prompt) => {
  if (prompt.startsWith('Someone')) return { english: 'Zanta Cement', amharic: '', other_spellings: [] };
  if (prompt.startsWith('You check')) return judge(prompt);
  return { facts: facts.filter((f) => prompt.includes(`<page id="${f.page}"`)) };
};
const go = (over) => runCheck({ name: 'Zanta Cement', logo: async () => null, search: async () => [PAGE, JOB], ask: ai(good), ...over });
const get = (p, key) => p.common.find((c) => c.key === key);

test('a proven fact is kept with its source and date', async () => {
  const p = await go();
  assert.equal(get(p, 'founded').items[0].value, '2004');
  assert.equal(get(p, 'founded').items[0].sources[0].published, '2026-05-02');
  assert.equal(get(p, 'staff').status, 'found');
  assert.equal(get(p, 'board').status, 'not_found');
});
test('a made-up quote, a changed number and an unknown page are thrown out', async () => {
  const p = await go({ ask: ai([
    { key: 'owner', label: 'Owner', value: 'Selam Holdings', quote: 'Zanta Cement belongs to Selam Holdings.', page: 'p1' },
    { key: 'staff', label: 'Staff', value: '12,000 people', quote: 'employs 1,200 people at its plant', page: 'p1' },
    { key: 'board', label: 'Board', value: 'Someone', quote: 'Zanta Cement was founded in 2004.', page: 'p9' }]) });
  assert.ok(['owner', 'staff', 'board'].every((k) => !get(p, k).items.length));
  assert.deepEqual(p.dropped.map((d) => d.reason), ['its proof is not on the page', 'a number in it is not in the proof']);
});
test("another employer's job advert is thrown out", async () => {
  const p = await go({ ask: ai([{ key: 'latest_hiring', label: 'Accountant', value: 'Accountant, until 5 March 2027', quote: 'is hiring an accountant until 5 March 2027', page: 'p2' }]) });
  assert.match(p.dropped[0].reason, /does not name this company/);
});
test('the second check can throw a fact out', async () => {
  const p = await go({ ask: ai(good, () => ({ verdicts: [{ id: 0, proves_it: true, same_company: false }, { id: 1, proves_it: false, same_company: true }] })) });
  assert.equal(p.facts, 0);
  assert.equal(p.dropped.length, 2);
});
test('when search is down, the ministry list still shows and nothing is called "not found"', async () => {
  const p = await go({ name: 'Raya Brewery', listed: { name: 'RAYA BREWERY', level: 'Platinum' }, award, search: async () => { throw new Error('down'); } });
  assert.equal(get(p, 'tax_award').items[0].value, 'Platinum, 2017 E.C.');
  assert.equal(get(p, 'owner').status, 'could_not_check');
  assert.match(p.problems[0], /search is not working/i);
});
test('when the AI is down or returns nonsense, pages are listed and fields say "could not check"', async () => {
  for (const ask of [async () => { throw new Error('down'); }, async () => 'banana', async () => ({ facts: [null, 7, { key: 'x' }] })]) {
    const p = await go({ ask });
    assert.equal(p.pages.length, 2);
    assert.equal(p.facts, 0);
  }
  const p = await go({ ask: async () => { throw new Error('down'); } });
  assert.equal(get(p, 'owner').status, 'could_not_check');
});
test('a slow AI cannot hold the check past its limit', async () => {
  const slow = (prompt, schema, signal) => new Promise((_, no) => signal.addEventListener('abort', () => no(signal.reason)));
  const keep = setInterval(() => {}, 50);
  const t = Date.now();
  await go({ ask: slow, limit: { names: 0.1, who: 0.1, search: 0.2, site: 0.2, read: 0.3, check: 0.4, again: 0.1, end: 0.6 } });
  clearInterval(keep);
  assert.ok(Date.now() - t < 1500);
});
test('pages that never name the company are not used', async () => {
  const p = await go({ search: async () => [{ url: 'https://a.example', title: 'Other', text: 'Nothing relevant here.', score: 1 }] });
  assert.equal(p.pages.length, 0);
});
test('different founding years are both shown', () => {
  const s = (u) => [{ url: u }];
  const items = combine([{ key: 'founded', label: 'Founded', value: '1957', sources: s('a') }, { key: 'founded', label: 'Started', value: '1972', sources: s('b') }, { key: 'founded', label: 'Founded', value: '1957', sources: s('c') }]);
  assert.equal(items.length, 2);
  assert.ok(items.every((i) => i.conflict));
  assert.equal(items[0].sources.length, 2);
});
test('phone numbers and emails are removed, other numbers stay', () => {
  const out = removeContacts('Call 0911 234 567, +251 11 551 2345 or a@b.et. Revenue 10,330,000,000 birr in 2025.');
  assert.doesNotMatch(out, /0911|551|a@b/);
  assert.match(out, /10,330,000,000 birr in 2025/);
});
test("a page dated today counts as undated", () => {
  const now = new Date('2026-12-24T12:00:00Z');
  assert.equal(trustedDate('2026-12-24', now), null);
  assert.equal(trustedDate('2026-08-29', now), '2026-08-29');
  assert.equal(trustedDate('nonsense', now), null);
});
test('similar company names are kept apart', () => {
  const r = onTheList('MIDROC Construction Ethiopia');
  assert.equal(r.listed.name, 'MIDROC CONSTRUCTION ETHIOPIA PLC');
  assert.ok(r.others.some((n) => /MIDROC Gold/i.test(n)));
  assert.equal(onTheList('Dashen Bank').others.some((n) => /Dashen Brewery/.test(n)), true);
  assert.equal(mentions('Dashen Bank opened a branch', ['Dashen Brewery']), false);
});

const fact = (key, label, value, published, more = {}) => ({ key, label, value, sources: [{ url: `https://${value}.example`, published }], ...more });

test('an owner named before a reported sale gets a warning', () => {
  const items = combine([
    fact('owner', 'Owner', 'Old Fund', '2017-12-07'), fact('owner', 'Owner', 'New Holdings', '2025-02-01'), fact('owner', 'Owner', 'Undated Fund', null),
    fact('owner', 'Sale in 2024', 'Old Fund sold it', '2024-08-29', { change: true }),
  ], '2025-06-01');
  assert.equal(items[0].value, 'New Holdings');
  assert.ok(items.slice(0, 2).every((i) => !i.warning) && items.slice(2).every((i) => i.warning));
  const warned = Object.fromEntries(items.map((i) => [i.value, i.warning]));
  assert.match(warned['Old Fund'], /29 August 2024 reports a change of owner/);
  assert.match(warned['Undated Fund'], /change of owner/);
  assert.equal(warned['New Holdings'], null);
});

test('old figures get a warning, and two staff counts disagree unless their years differ', () => {
  const [b, a] = combine([fact('staff', 'Staff', '261', '2019-01-01'), fact('staff', 'Number of employees', '1,000', '2025-01-01')], '2025-06-01');
  assert.ok(a.conflict && b.conflict);
  assert.match(a.warning, /From 2019/);
  assert.equal(b.warning, null);
  assert.ok(!combine([fact('staff', 'Staff in 2019', '261', null), fact('staff', 'Staff in 2024', '1,000', null)]).some((i) => i.conflict));
  assert.ok(!combine([fact('staff', 'Women on staff', '84', null), fact('staff', 'Staff', '613', null)]).some((i) => i.conflict));
});

test('contact databases and machine-written summaries are never a source', async () => {
  const p = await go({ search: async () => [PAGE, { ...PAGE, url: 'https://exa.ai/library/person/1' }, { ...PAGE, url: 'https://people.equilar.com/bio/1' }] });
  assert.deepEqual(p.pages.map((x) => x.url), [PAGE.url]);
});

test('a missing main detail is searched for again', async () => {
  const LATE = { url: 'https://late.example/owner', title: 'Who owns Zanta Cement', score: 1, text: 'Zanta Cement belongs to Selam Holdings since 2011.' };
  const facts = [...good, { key: 'owner', label: 'Owner', value: 'Selam Holdings', quote: 'Zanta Cement belongs to Selam Holdings', page: 'p3' }];
  const p = await go({ search: async (q) => (q.includes('owner sold') ? [LATE] : [PAGE, JOB]), ask: ai(facts) });
  assert.equal(get(p, 'owner').items[0].value, 'Selam Holdings');
});

test('while it works, open fields say "looking", never "not found"', async () => {
  const events = [];
  await go({ emit: (e) => events.push(e) });
  const states = events.filter((e) => e.type === 'so_far').map((e) => e.common.find((c) => c.key === 'owner').status);
  assert.equal(states[0], 'looking');
  assert.equal(events.at(-1).profile.common.some((c) => c.status === 'looking'), false);
  const bar = events.filter((e) => e.type === 'progress').map((e) => e.done);
  assert.deepEqual(bar, [...bar].sort((a, b) => a - b));
});

test("a person's name is not taken as the company's Amharic name", async () => {
  const names = ['Ethio Telecom', 'ኢትዮ ቴሌኮም'], page = { title: 'x', text: 'ፍሬህይወት ታምሩ የኢትዮ ቴሌኮም ዋና ሥራ አስፈፃሚ' };
  assert.match(whyDrop({ key: 'name_am', value: 'ፍሬህይወት ታምሩ', quote: 'ፍሬህይወት ታምሩ የኢትዮ ቴሌኮም' }, page, names), /Amharic/);
  assert.equal(whyDrop({ key: 'name_am', value: 'ኢትዮ ቴሌኮም', quote: 'የኢትዮ ቴሌኮም ዋና ሥራ አስፈፃሚ' }, page, names), null);
});

test('a different ending is not a different company', () => {
  assert.equal(onTheList('Habesha Breweries').others.some((n) => /habesha brew/i.test(n)), false);
});

test('the logo is found on a home page, not a partner logo', () => {
  const html = '<link rel="icon" href="/fav.png"><header><a class="navbar-brand"><img src="/img/zanta-logo.png" alt="Zanta"></a></header><div class="partners"><img src="/p/bank-logo.png"></div>';
  assert.equal(logoLinks(html, 'https://zanta.example/', ['Zanta Cement'])[0]?.url, 'https://zanta.example/img/zanta-logo.png');
  assert.equal(ownSite('www.awashwines.com', ['Awash Wine']), true);
  assert.equal(ownSite('awashbank.com', ['Awash Wine']), false);
  assert.equal(ownSite('bina.et', ['Awash Wine']), false);
  assert.equal(publicUrl('http://169.254.169.254/latest'), null);
  assert.equal(publicUrl('http://localhost/x'), null);
});

test('a short Amharic name passes, and an event is not an owner', () => {
  const page = { text: 'ኢትዮ ቴሌኮም። The conversion from a public enterprise took place in 2024.' };
  assert.equal(whyDrop({ key: 'name_am', value: 'ኢትዮ ቴሌኮም', quote: 'ኢትዮ ቴሌኮም' }, page, ['Ethio Telecom']), null);
  assert.match(whyDrop({ key: 'owner', value: 'The conversion from a public enterprise', quote: 'The conversion from a public enterprise' }, page, ['Ethio Telecom']), /event/);
});

test('the web address printed on a page beats a suggested one', () => {
  const pages = [{ url: 'https://directory.example/bgi', text: 'BGI Ethiopia, brewery. Web: www.bgiethiopia.com' }];
  assert.equal(siteOf(pages, ['BGI Ethiopia'], 'bgietiopia.com'), 'https://bgiethiopia.com/');
});

test('the legal form is read only when it follows the company name', () => {
  assert.equal(legalForm('Awash Wine Share Company | 8miles', ['Awash Wine']), 'Share company');
  assert.equal(legalForm('Kerchanshe Trading PLC exports coffee', ['Kerchanshe Trading']), 'Private limited company');
  assert.equal(legalForm('Awash Wine scored well. Other Share Company', ['Awash Wine']), null);
});

test('a commercial director is not the top leader', () => {
  const page = { text: 'Neil Campford, commercial director of Awash Wine' };
  assert.match(whyDrop({ key: 'top_leader', label: 'Commercial Director', value: 'Neil Campford', quote: page.text }, page, ['Awash Wine']), /top leader/);
});

test('a web address that was taken over by another site gives no logo', async () => {
  const real = globalThis.fetch, html = '<title>Casino</title><img class="logo" src="/logo.png">';
  try {
    globalThis.fetch = async (u) => (String(u).startsWith('https://zantacement.com') ? new Response(null, { status: 302, headers: { location: 'https://casino.example/' } }) : new Response(html, { headers: { 'content-type': 'text/html' } }));
    assert.equal(await findLogo('https://zantacement.com/', AbortSignal.timeout(1000)), null);
    globalThis.fetch = async () => new Response(html, { headers: { 'content-type': 'text/html' } });
    assert.equal(await findLogo('https://zantacement.com/', AbortSignal.timeout(1000), { names: ['Zanta Cement'], confirmed: false }), null);
  } finally { globalThis.fetch = real; }
});

test('a live fact carries the words that prove it', async () => {
  assert.equal(get(await go(), 'founded').items[0].sources[0].quote, 'Zanta Cement was founded in 2004.');
});

test('the second check is told the other spellings and the similar companies', async () => {
  let seen = '';
  const ask = async (prompt) => {
    if (prompt.startsWith('Someone')) return { english: 'Zanta Cement', amharic: '', other_spellings: ['Zanta Abol Cement'] };
    if (prompt.startsWith('You check')) { seen = prompt; return allTrue(prompt); }
    return { facts: good.filter((f) => prompt.includes(`<page id="${f.page}"`)) };
  };
  await go({ ask, others: ['Zanta Bank'] });
  assert.match(seen, /written as: "Zanta Cement", "Zanta Abol Cement"/);
  assert.match(seen, /not another company such as "Zanta Bank"/);
});

test('the buyer in a reported sale is not called out of date, the seller is', () => {
  const sale = (value) => fact('owner', 'Change of owner', value, null, { change: true });
  const warned = (owner, s) => combine([fact('owner', 'Owner', owner, null), sale(s)]).find((i) => !i.change).warning;
  assert.equal(warned('BGI Ethiopia', 'BGI acquired all shares held by Ethiopians'), null);
  assert.equal(warned('Selam Holdings', 'Abol Group sold to Selam Holdings'), null);
  assert.match(warned('Abol Group', 'Abol Group sold to Selam Holdings'), /out of date/);
  assert.match(warned('Abol Group', 'Selam Holdings acquired 80% from Abol Group'), /out of date/);
});

test('the date in a web address beats a later one', () => {
  const now = new Date('2026-12-25T12:00:00Z');
  assert.equal(trustedDate('2026-03-26', now, 'https://a.example/feature/2020/10/07/brewery'), '2020-10-07');
  assert.equal(trustedDate('2026-03-26', now, 'https://a.example/brewery'), '2026-03-26');
});

test('pages an AI wrote are not used', async () => {
  const p = await go({ search: async () => [PAGE, { ...PAGE, url: 'https://b.example/x', title: '[Gen-AI Analysis] Zanta Cement grows' }] });
  assert.deepEqual(p.pages.map((x) => x.url), [PAGE.url]);
});

test('a shareholder list newer than the sale is not called out of date', () => {
  const items = combine([
    fact('owner', 'Shareholders in 2023', 'Abol Group owns 43.8%', null), fact('owner', 'Owner in 2020', 'Old Fund', null),
    fact('owner', 'Acquisition of shares', 'Selam Holdings bought a 40% stake from Old Fund', '2022-07-02', { change: true }),
  ], '2026-12-25');
  const warned = Object.fromEntries(items.map((i) => [i.label, i.warning]));
  assert.equal(warned['Shareholders in 2023'], null);
  assert.equal(warned['Acquisition of shares'], null);
  assert.match(warned['Owner in 2020'], /out of date/);
});

test('a year and a fuller date in the same year are one founding date', () => {
  const items = combine([fact('founded', 'Year established', '2008', null), fact('founded', 'Date established', 'September 2008', null)]);
  assert.equal(items.length, 1);
  assert.equal(items[0].value, 'September 2008');
  assert.equal(items[0].sources.length, 2);
  assert.equal(combine([fact('founded', 'Founded', '2008', null), fact('founded', 'Founded', 'May 2010', null)]).length, 2);
});

test('a board chairman is not the top leader, an executive chairman is', () => {
  const page = { text: 'Abebe Kebede, chairman of Zanta Cement' }, f = { key: 'top_leader', value: 'Abebe Kebede', quote: page.text };
  assert.match(whyDrop({ ...f, label: 'Board Chairman' }, page, ['Zanta Cement']), /chair/);
  assert.equal(whyDrop({ ...f, label: 'Executive Chairman' }, page, ['Zanta Cement']), null);
});

test('an old risk says when it is from', () => {
  assert.match(combine([fact('risk', 'Risk', 'Short of cash', '2024-06-29')], '2026-12-25')[0].warning, /From 2024/);
});

const LAW = { url: 'https://ewla.example/about', title: 'Ethiopian Women Lawyers Association (EWLA)', score: 1, text: 'Ethiopian Women Lawyers Association (EWLA) was founded in 1995.' };
const WILD = { url: 'https://ewnhs.example/about', title: 'Ethiopian Wildlife and Natural History Society', score: 0.9, text: 'Ethiopian Wildlife and Natural History Society, once called EWLA, was founded in 1966.' };
const org = (full_name, pages, over) => ({ full_name, amharic_name: '', short_name: 'EWLA', line: 'Association', website: '', pages, fits: true, ...over });
const two = [org('Ethiopian Women Lawyers Association', ['s1']), org('Ethiopian Wildlife and Natural History Society', ['s2'])];
const founded = (value, page, quote) => ({ key: 'founded', label: 'Founded', value, quote, page });
const mixed = (orgs, facts) => async (prompt) => {
  if (prompt.startsWith('Someone in Ethiopia typed "')) return { organisations: orgs };
  if (prompt.startsWith('Someone')) return { english: '', amharic: '', other_spellings: [] };
  if (prompt.startsWith('You check')) return allTrue(prompt);
  return { facts: facts.filter((f) => prompt.includes(`<page id="${f.page}"`)) };
};

test('a short name that fits two organisations asks, and collects no facts', async () => {
  const events = [];
  const p = await go({ name: 'EWLA', search: async () => [LAW, WILD], ask: mixed(two, []), emit: (e) => events.push(e) });
  assert.deepEqual(p.choose.map((o) => o.name).sort(), ['Ethiopian Wildlife and Natural History Society', 'Ethiopian Women Lawyers Association']);
  assert.equal(p.facts, 0);
  assert.equal(events.at(-1).type, 'choose');
});

test('after the choice, pages of the other organisation are not read', async () => {
  const p = await go({ name: 'Ethiopian Women Lawyers Association', sure: true, search: async () => [WILD, LAW], ask: mixed([org('Ethiopian Women Lawyers Association', ['s2']), org('Ethiopian Wildlife and Natural History Society', ['s1'])], [founded('1995', 'p1', 'was founded in 1995')]) });
  assert.deepEqual(p.pages.map((x) => x.url), [LAW.url]);
  assert.equal(get(p, 'founded').items[0].value, '1995');
});

test('a full name goes straight on, a shared first word asks', () => {
  const o = (name, fits = true) => ({ name, amharic: '', short: '', line: '', site: null, urls: [], fits });
  const banks = [o('Awash Bank'), o('Awash Wine Share Company')];
  assert.equal(decide('Awash Wine', banks).who.name, 'Awash Wine Share Company');
  assert.equal(decide('Awash', banks).choose.length, 2);
  assert.equal(decide('Awash', [o('Awash Wine')], ['AWASH INSURANCE COMPANY SC']).choose.length, 2);
  assert.equal(decide('Ethio Telecom', [o('Ethio telecom'), o('Safaricom Ethiopia', false)]).who.name, 'Ethio telecom');
  assert.equal(decide('Awash', banks, [], true).choose, null);
});

test('founders are not owners, a legal form is not a group, and a date keeps the year it can prove', () => {
  const page = { text: 'Dashen Bank was established by 11 businessmen and professionals. The bank is a share company.' };
  assert.match(whyDrop({ key: 'owner', label: 'Owner', value: '11 businessmen and professionals', quote: 'was established by 11 businessmen and professionals' }, page, ['Dashen Bank']), /started it/);
  assert.match(whyDrop({ key: 'group', label: 'Group', value: 'Share company', quote: 'The bank is a share company' }, page, ['Dashen Bank']), /type of company/);
  assert.equal(provenYear('September 20, 1995', 'established in September 1995'), '1995');
  assert.equal(provenYear('September 20, 1995', 'established on September 20, 1995'), 'September 20, 1995');
});

test('words of a name must stand close together', () => {
  assert.equal(mentions(`Women in parks. ${'Birds and trees. '.repeat(20)} Lawyers met the association.`, ['Ethiopian Women Lawyers Association']), false);
  assert.equal(mentions('Habesha Brewery S.C.', ['Habesha Breweries']), true);
});

test('an association without an owner says so, and an old leader gets a warning', async () => {
  const text = 'Zanta Cement Association is an association. In 2015 its director was Abebe Kebede.';
  const p = await go({ search: async () => [{ ...PAGE, date: null, text }], ask: ai([
    { key: 'company_type', label: 'Company type', value: 'Association', quote: 'is an association', page: 'p1' },
    { key: 'top_leader', label: 'Director in 2015', value: 'Abebe Kebede', quote: 'In 2015 its director was Abebe Kebede', page: 'p1' }]) });
  assert.equal(get(p, 'owner').status, 'not_applicable');
  assert.match(get(p, 'top_leader').items[0].warning, /From 2015/);
});

test('a founding sentence the AI overlooked is found, but not one about somebody else', () => {
  const text = 'Dashen Bank was established on September 20, 1995 with a capital of 14.9 million.\nThe ministry was established in 1907.';
  assert.deepEqual(foundingLines({ text }, ['Dashen Bank']).map((f) => f.value), ['1995']);
  assert.equal(foundingLines({ text: 'The bank was founded in 1995.' }, ['Dashen Bank']).length, 0);
  assert.equal(foundingLines({ text: 'The bank was founded in 1995.' }, ['Dashen Bank'], true).length, 1);
});

test('a company selling something else is not a change of its owner', () => {
  const say = (value) => whyDrop({ key: 'owner_change', label: 'Change of owner', value, quote: value }, { text: value }, ['Dashen Bank']);
  assert.match(say('Dashen Bank sold its 40 percent interest in Tana Department Store'), /something else/);
  assert.equal(say('Dashen Bank was acquired by Selam Holdings'), null);
  assert.equal(say('Selam Holdings bought a stake in Dashen Bank'), null);
  assert.equal(say('The owners of Dashen Bank sold a 40 percent stake'), null);
});

test('two spellings of one name are one choice', () => {
  assert.equal(sameWords('Zemen Technologies PLC', 'Zemen Technology'), true);
  assert.equal(sameWords('Zemen Bank', 'Zemen Technology'), false);
});

test('a donor logo or a "coming soon" picture is never shown as the company\u2019s own', async () => {
  const real = globalThis.fetch, png = Buffer.alloc(200, 1);
  const html = `<header><a href="/"><img src="/img/top.png" alt="Zanta Cement logo"></a></header>
    <section><h2>Our work</h2>${'<p>text</p>'.repeat(60)}<img class="logo-item" src="/img/canada-logo.jpg"><img src="/img/coming-soon-logo.png"></section>`;
  assert.deepEqual(logoLinks(html, 'https://zanta.example/', ['Zanta Cement']).map((l) => l.url), ['https://zanta.example/img/top.png']);
  const only = html.replace(/<header>.*<\/header>/, '');
  assert.deepEqual(logoLinks(only, 'https://zanta.example/', ['Zanta Cement']), []);
  const say = (kind) => async () => ({ pictures: [{ number: 1, words: '', kind }] });
  const find = (look) => findLogo('https://zanta.example/', AbortSignal.timeout(2000), { names: ['Zanta Cement'], look });
  try {
    globalThis.fetch = async (u) => (String(u).endsWith('.png') ? new Response(png, { headers: { 'content-type': 'image/png' } }) : String(u).includes('google') ? new Response('', { status: 404 }) : new Response(html, { headers: { 'content-type': 'text/html' } }));
    assert.match((await find(say('own_logo'))).image, /^data:image\/png/);
    assert.equal(await find(say('other_organisation')), null);
    assert.equal(await find(say('not_a_logo')), null);
    assert.match((await find(async () => { throw new Error('busy'); })).image, /^data:/); // its description names the company
  } finally { globalThis.fetch = real; }
});
