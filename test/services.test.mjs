import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { ready, webSearch } from '../lib/live/services.mjs';

const KEYS = ['GEMINI_API_KEY', 'EXA_API_KEY', 'TAVILY_API_KEY', 'EXA_BASE_URL', 'TAVILY_BASE_URL'];
const before = Object.fromEntries(KEYS.map((k) => [k, process.env[k]])), realFetch = globalThis.fetch, realLog = console.error;
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
const EXA = { results: [{ url: 'https://a.example', title: null, text: 'First', publishedDate: '2026-05-01T00:00:00.000Z' }, { url: 'https://b.example', title: 'B' }] };

beforeEach(() => { KEYS.forEach((k) => delete process.env[k]); console.error = () => {}; });
afterEach(() => { KEYS.forEach((k) => (before[k] === undefined ? delete process.env[k] : (process.env[k] = before[k]))); globalThis.fetch = realFetch; console.error = realLog; });

test('either search key is enough, but the AI key is always needed', () => {
  assert.equal(ready(), false);
  process.env.EXA_API_KEY = 'x';
  assert.equal(ready(), false);
  process.env.GEMINI_API_KEY = 'x';
  assert.equal(ready(), true);
  delete process.env.EXA_API_KEY;
  assert.equal(ready(), false);
  process.env.TAVILY_API_KEY = 'x';
  assert.equal(ready(), true);
});

test('Exa is asked for page text, without sites that need a login, and keeps its order', async () => {
  process.env.EXA_API_KEY = 'secret';
  let sent;
  globalThis.fetch = async (url, o) => { sent = { url, headers: o.headers, body: JSON.parse(o.body) }; return reply(EXA); };
  const pages = await webSearch('Zanta Cement');
  assert.equal(sent.url, 'https://api.exa.ai/search');
  assert.equal(sent.headers['x-api-key'], 'secret');
  assert.ok(sent.body.contents.text);
  assert.ok(['facebook.com', 'linkedin.com'].every((d) => sent.body.excludeDomains.includes(d)));
  assert.deepEqual(pages[0], { url: 'https://a.example', title: '', text: 'First', date: '2026-05-01T00:00:00.000Z', score: 1, icon: undefined, images: undefined });
  assert.equal(pages[1].text, '');
  assert.ok(pages[0].score > pages[1].score);
});

test('Exa steps in when Tavily fails', async () => {
  process.env.TAVILY_API_KEY = 'x'; process.env.EXA_API_KEY = 'x';
  const asked = [];
  globalThis.fetch = async (url) => { asked.push(new URL(url).hostname); return url.includes('tavily') ? reply({}, 432) : reply(EXA); };
  assert.equal((await webSearch('Zanta')).length, 2);
  assert.deepEqual(asked, ['api.tavily.com', 'api.exa.ai']);
});

test('a search that fails everywhere says so instead of looking empty', async () => {
  process.env.EXA_API_KEY = 'x';
  globalThis.fetch = async () => reply({}, 402);
  await assert.rejects(webSearch('Zanta'), /402/);
});
