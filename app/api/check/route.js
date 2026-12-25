import { runCheck } from '../../../lib/live/check.mjs';
import { award, onTheList } from '../../../lib/live/listed.mjs';
import { gemini, ready, webSearch } from '../../../lib/live/services.mjs';
import { normalise } from '../../../lib/search.mjs';

export const maxDuration = 180;
export const dynamic = 'force-dynamic';

// Kept in memory only: a saved result is reused for a day, and one visitor cannot use up the free limits.
const saved = new Map(), visits = new Map();
const DAY = 864e5, WINDOW = 6e5, PER_WINDOW = 12;

function tooMany(ip) {
  const recent = (visits.get(ip) ?? []).filter((t) => Date.now() - t < WINDOW);
  if (recent.length >= PER_WINDOW) return true;
  visits.set(ip, [...recent, Date.now()]);
  if (visits.size > 5000) visits.clear();
  return false;
}

const fail = (code, message, status) => Response.json({ code, message }, { status });

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
  if (normalise(name).length < 2) return fail('name', 'Type a company name first.', 400);

  const key = normalise(name), old = saved.get(key);
  if (old && Date.now() - old.at < DAY && !body.again) return Response.json({ saved: old.profile });

  const { listed, others } = onTheList(name);
  if (!ready()) return Response.json({ code: 'off', listed, award }, { status: 503 });
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local')) return fail('busy', 'Too many checks in a short time. Try again in ten minutes.', 429);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event) => { try { controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`)); } catch { /* the visitor left */ } };
      try {
        const profile = await runCheck({ name, listed, award, others, find: onTheList, sure: Boolean(body.sure), search: webSearch, ask: (prompt, schema, signal, light, images) => gemini(prompt, schema, signal, { light, images, report: (text) => emit({ type: 'retry', text }) }), emit });
        if (!profile.problems.length && profile.facts > 2) {
          if (saved.size > 500) saved.clear();
          saved.set(key, { at: Date.now(), profile });
        }
      } catch (e) {
        console.error('Live check failed', e);
        emit({ type: 'failed' });
      }
      try { controller.close(); } catch { /* already closed */ }
    },
  });
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}
