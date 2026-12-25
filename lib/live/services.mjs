// The outside services: a web search (Exa or Tavily) and the AI. Swapping one means changing only its function here.
export class ServiceError extends Error {
  constructor(message, retry = false) { super(message); this.retry = retry; }
}

const NO_LOGIN_NEEDED = ['facebook.com', 'linkedin.com', 'instagram.com', 'x.com', 'twitter.com', 'tiktok.com', 'pinterest.com'];

async function post(url, headers, body, signal) {
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal });
  } catch (e) {
    throw new ServiceError(e.name === 'TimeoutError' || e.name === 'AbortError' ? 'took too long' : 'did not answer', true);
  }
  if (!res.ok) throw new ServiceError(`answered with error ${res.status}`, res.status === 429 || res.status >= 500);
  return res.json();
}

// Both searches return the same shape, with each page's text: { url, title, text, date, score }.

async function tavily(query, signal) {
  const data = await post(`${process.env.TAVILY_BASE_URL ?? 'https://api.tavily.com'}/search`, { authorization: `Bearer ${process.env.TAVILY_API_KEY}` }, {
    query, topic: 'general', country: 'ethiopia', search_depth: 'basic', max_results: 6,
    include_raw_content: 'markdown', include_published_date: true, exclude_domains: NO_LOGIN_NEEDED,
  }, signal);
  return (data.results ?? []).map((r) => ({ url: r.url, title: r.title, text: r.raw_content || r.content || '', date: r.published_date, score: r.score ?? 0 }));
}

async function exa(query, signal) {
  const data = await post(`${process.env.EXA_BASE_URL ?? 'https://api.exa.ai'}/search`, { 'x-api-key': process.env.EXA_API_KEY }, {
    query, type: 'auto', numResults: 6, userLocation: 'ET', excludeDomains: NO_LOGIN_NEEDED,
    contents: { text: { maxCharacters: 60000 } },
  }, signal);
  // Exa gives no score, only its order, so the first result of every search counts the most.
  return (data.results ?? []).map((r, i) => ({ url: r.url, title: r.title ?? '', text: r.text ?? '', date: r.publishedDate, score: 1 / (i + 1) }));
}

const SEARCHES = [['TAVILY_API_KEY', tavily], ['EXA_API_KEY', exa]];

/** Web search with whichever key is set. With both, the second service steps in when the first one fails. */
export async function webSearch(query, signal) {
  let last = new ServiceError('no search key is set');
  for (const [key, search] of SEARCHES) {
    if (!process.env[key]) continue;
    try { return await search(query, signal); } catch (e) {
      last = e;
      console.error(`Search with ${search.name} failed: ${e.message}`);
      if (signal?.aborted) break;
    }
  }
  throw last;
}

const MODELS = (process.env.GEMINI_MODELS ?? 'gemini-3.8-flash,gemini-3.5-flash-lite').split(',');

/** Asks the AI for JSON. If the first model is busy or returns nonsense, the backup model gets one try. */
export async function gemini(prompt, schema, signal) {
  let last;
  for (const model of MODELS) {
    try {
      const data = await post(`${process.env.GEMINI_BASE_URL ?? 'https://generativelanguage.googleapis.com'}/v1beta/models/${model}:generateContent`, { 'x-goog-api-key': process.env.GEMINI_API_KEY }, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema, thinkingConfig: { thinkingLevel: model.includes('lite') ? 'MINIMAL' : 'LOW' } },
      }, signal);
      const text = (data.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('');
      try { return JSON.parse(text); } catch { throw new ServiceError('returned something we could not read', true); }
    } catch (e) {
      last = e;
      if (!e.retry || signal?.aborted) throw e;
    }
  }
  throw last;
}

/** The live check needs the AI and at least one web search. */
export const ready = () => Boolean(process.env.GEMINI_API_KEY) && SEARCHES.some(([key]) => process.env[key]);
