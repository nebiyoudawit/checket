// The outside services: a web search (Exa or Tavily) and the AI. Swapping one means changing only its function here.
import { LEFT_OUT } from './text.mjs';

export class ServiceError extends Error {
  constructor(message, retry = false, wait = 0) { super(message); this.retry = retry; this.wait = wait; }
}

async function post(url, headers, body, signal) {
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal });
  } catch (e) {
    throw new ServiceError(e.name === 'TimeoutError' || e.name === 'AbortError' ? 'took too long' : 'did not answer', true);
  }
  if (!res.ok) {
    // Google says which limit was reached and how long to wait. Neither contains a key.
    const details = (await res.json().catch(() => null))?.error?.details ?? [];
    const limit = details.flatMap((d) => d.violations ?? []).map((v) => `${v.quotaId ?? ''} ${v.quotaValue ?? ''}`.trim())[0];
    const wait = parseFloat(details.find((d) => d.retryDelay)?.retryDelay ?? 0) * 1000;
    throw new ServiceError(`answered with error ${res.status}${limit ? ` (${limit})` : ''}`, res.status === 429 || res.status >= 500, wait);
  }
  return res.json();
}

// Both searches return the same shape, with each page's text: { url, title, text, date, score }.
// With `site`, only pages of that website come back.

async function tavily(query, signal, site) {
  const data = await post(`${process.env.TAVILY_BASE_URL ?? 'https://api.tavily.com'}/search`, { authorization: `Bearer ${process.env.TAVILY_API_KEY}` }, {
    query, topic: 'general', country: 'ethiopia', search_depth: 'basic', max_results: 6,
    include_raw_content: 'markdown', include_published_date: true, ...(site ? { include_domains: [site] } : { exclude_domains: LEFT_OUT }),
  }, signal);
  return (data.results ?? []).map((r) => ({ url: r.url, title: r.title, text: r.raw_content || r.content || '', date: r.published_date, score: r.score ?? 0 }));
}

async function exa(query, signal, site) {
  const data = await post(`${process.env.EXA_BASE_URL ?? 'https://api.exa.ai'}/search`, { 'x-api-key': process.env.EXA_API_KEY }, {
    query, type: 'auto', numResults: 6, userLocation: 'ET', ...(site ? { includeDomains: [site] } : { excludeDomains: LEFT_OUT }),
    contents: { text: { maxCharacters: 60000 }, ...(site ? { extras: { imageLinks: 12 } } : {}) },
  }, signal);
  // Exa gives no score, only its order, so the first result of every search counts the most.
  return (data.results ?? []).map((r, i) => ({ url: r.url, title: r.title ?? '', text: r.text ?? '', date: r.publishedDate, score: 1 / (i + 1), icon: r.favicon, images: r.extras?.imageLinks }));
}

const SEARCHES = [['TAVILY_API_KEY', tavily], ['EXA_API_KEY', exa]];

/** Web search with whichever key is set. With both, the second service steps in when the first one fails. */
export async function webSearch(query, signal, site) {
  let last = new ServiceError('no search key is set');
  for (const [key, search] of SEARCHES) {
    if (!process.env[key]) continue;
    try { return await search(query, signal, site); } catch (e) {
      last = e;
      console.error(`Search with ${search.name} failed: ${e.message}`);
      if (signal?.aborted) break;
    }
  }
  throw last;
}

const MODELS = (process.env.GEMINI_MODELS ?? 'gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite').split(',');
const isLite = (model) => model.includes('lite');
const PATIENCE = 10000; // when a model has said nothing for this long, the next one is asked too
const usedUp = new Map(); // models whose free limit for the day is reached, and when to try them again

async function askModel(model, prompt, schema, signal, images) {
  const data = await post(`${process.env.GEMINI_BASE_URL ?? 'https://generativelanguage.googleapis.com'}/v1beta/models/${model}:generateContent`, { 'x-goog-api-key': process.env.GEMINI_API_KEY }, {
    contents: [{ role: 'user', parts: [...images.map((inlineData) => ({ inlineData })), { text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema, thinkingConfig: { thinkingLevel: isLite(model) ? 'MINIMAL' : 'LOW' } },
  }, signal);
  const text = (data.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('');
  try { return JSON.parse(text); } catch { throw new ServiceError('returned something we could not read', true); }
}

/**
 * Asks the AI for JSON, and does not give up easily: if a model is busy, stuck or returns nonsense, the next
 * one is asked, and then all once more after a pause. The first good answer wins.
 * Each model has its own free limit, so small jobs (`light`) start with the small models,
 * and a model that has reached its limit for the day is left alone for an hour.
 */
export function gemini(prompt, schema, signal, { light = false, images = [], report = () => {} } = {}) {
  const sorted = light ? [...MODELS.filter(isLite), ...MODELS.filter((m) => !isLite(m))] : MODELS;
  const left = sorted.filter((m) => !(usedUp.get(m) > Date.now()));
  const order = left.length ? left : sorted, plan = [...order, ...order];
  return new Promise((resolve, reject) => {
    const stop = new AbortController(), errors = [];
    let next = 0, running = 0, timer = null, over = false;
    const end = (how, value) => { if (over) return; over = true; clearTimeout(timer); signal?.removeEventListener('abort', quit); stop.abort(); how(value); };
    const fail = () => { console.error(`AI failed: ${errors.join('; ')}`); end(reject, new ServiceError(errors.join('; ') || 'ran out of time')); };
    const quit = () => { errors.push('ran out of time'); fail(); };
    const start = () => {
      clearTimeout(timer);
      if (over || next === plan.length) return;
      const model = plan[next++];
      running += 1;
      if (next < plan.length) timer = setTimeout(() => { report(`${model} is slow`); start(); }, PATIENCE);
      askModel(model, prompt, schema, stop.signal, images).then((v) => end(resolve, v), (e) => {
        running -= 1;
        if (over) return;
        errors.push(`${model} ${e.message}`);
        report(`${model} ${e.message}`);
        if (/PerDay/.test(e.message)) usedUp.set(model, Date.now() + 3600000);
        if (!e.retry) return fail();
        if (next === plan.length) { if (!running) fail(); return undefined; }
        if (running) return undefined; // another try is still going
        clearTimeout(timer);
        timer = setTimeout(start, next < order.length ? 0 : Math.min(20000, Math.max(3000, e.wait)));
        return undefined;
      });
    };
    if (signal?.aborted) return quit();
    signal?.addEventListener('abort', quit);
    start();
    return undefined;
  });
}

/** The live check needs the AI and at least one web search. */
export const ready = () => Boolean(process.env.GEMINI_API_KEY) && SEARCHES.some(([key]) => process.env[key]);
