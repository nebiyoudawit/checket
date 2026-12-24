'use client';
import { useEffect, useRef, useState } from 'react';
import Ropes from './Ropes';
import { Cell, Fact, Source, Sources } from './Source';
import Weave from './Weave';
import { sourceDate } from '../lib/dates.mjs';

const STAGES = [['search', 'Searching the web'], ['read', 'Reading the pages'], ['check', 'Checking every fact']];

function Result({ profile }) {
  const found = profile.common.filter((c) => c.items.length).length;
  const [all, setAll] = useState(false);
  return (
    <>
      <p className="lead">
        {profile.pages.length
          ? `Built live in ${profile.seconds} seconds from ${profile.pages.length} public pages. We found ${found} of the 20 main facts.`
          : 'No public pages naming this company came back. Check the spelling, or try its Amharic name.'}
      </p>
      {profile.pages.length > 0 && <Weave found={profile.common.map((c) => c.items.length > 0)} />}
      <dl>{profile.common.map((c) => (
        <div key={c.key}><dt>{c.label}</dt><dd>{c.status === 'could_not_check' ? <span className="nf">Could not check</span> : <Cell item={c} />}</dd></div>
      ))}</dl>
      {profile.dropped.length > 0 && (
        <section className="dropped">
          <h2>Thrown out by our checks</h2>
          <p className="lead">The AI suggested these, but they failed a check, so they are not in the profile. Don&rsquo;t rely on them.</p>
          <ul>{(all ? profile.dropped : profile.dropped.slice(0, 5)).map((d, i) => <li key={i}><s>{d.value}</s> <span>because {d.reason}</span></li>)}</ul>
          {profile.dropped.length > 5 && !all && <button type="button" onClick={() => setAll(true)}>Show all {profile.dropped.length}</button>}
        </section>
      )}
      {profile.pages.length > 0 && (
        <section><h2>Pages we read</h2><ul className="srclist">{profile.pages.map((s) => <li key={s.url}><Source s={s} /></li>)}</ul></section>
      )}
    </>
  );
}

export default function LiveCheck({ name }) {
  const [run, setRun] = useState(0);
  const [state, setState] = useState({ stage: 'search', pages: [], facts: [], problems: [], dropped: 0 });
  const [end, setEnd] = useState(null);   // { profile } | { off, listed, award } | { error }
  const [seconds, setSeconds] = useState(0);
  const began = useRef(0);

  useEffect(() => {
    if (!name) return undefined;
    const stop = new AbortController();
    began.current = Date.now();
    setState({ stage: 'search', pages: [], facts: [], problems: [], dropped: 0 });
    setEnd(null); setSeconds(0);
    const clock = setInterval(() => setSeconds(Math.round((Date.now() - began.current) / 1000)), 250);
    let finished = false, pause = 0;
    const finish = (v) => { finished = true; clearInterval(clock); setEnd(v); };
    const take = (e) => {
      if (e.type === 'done') {
        finished = true; clearInterval(clock);
        pause = setTimeout(() => finish({ profile: e.profile }), e.profile.facts ? 2600 : 0);   // long enough to see the last facts arrive
        return undefined;
      }
      if (e.type === 'failed') return finish({ error: 'Something broke during this check.' });
      return setState((s) => {
        if (e.type === 'stage') return { ...s, stage: e.stage };
        if (e.type === 'page') return { ...s, pages: [...s.pages, e.page] };
        if (e.type === 'fact') return { ...s, facts: [...s.facts, e.fact] };
        if (e.type === 'dropped') return { ...s, dropped: s.dropped + 1 };
        if (e.type === 'problem') return { ...s, problems: [...s.problems, e.text] };
        return s;
      });
    };
    (async () => {
      try {
        const res = await fetch('/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, again: run > 0 }), signal: stop.signal });
        if (res.headers.get('content-type')?.includes('application/json')) {
          const data = await res.json();
          return finish(data.saved ? { profile: data.saved } : data.code === 'off' ? { off: true, ...data } : { error: data.message });
        }
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          const lines = (rest + value).split('\n');
          rest = lines.pop();
          lines.filter(Boolean).forEach((l) => take(JSON.parse(l)));
        }
        if (!finished) finish({ error: 'The connection dropped before the check finished.' });
      } catch (e) {
        if (!stop.signal.aborted) finish({ error: 'We could not reach CheckET. Check your internet connection.' });
      }
      return undefined;
    })();
    return () => { stop.abort(); clearInterval(clock); clearTimeout(pause); };
  }, [name, run]);

  if (!name) return <><h1>Check a company</h1><p className="lead">Type a company name in the search box above.</p></>;

  const again = <button type="button" onClick={() => setRun(run + 1)}>Check again</button>;
  const problems = end?.profile?.problems ?? state.problems;
  const notes = problems.length > 0 && <div className="clash">{problems.map((p) => <div key={p}>{p}</div>)}</div>;

  if (end?.off) {
    return (
      <>
        <h1>{name}</h1>
        {end.listed && <Fact label="Taxpayer award" value={`${end.listed.level}, 2017 E.C.`} sources={[end.award]} />}
        <p className="lead">We haven&rsquo;t researched this company yet, and live checks aren&rsquo;t switched on. {end.listed ? 'This is only what the ministry list says.' : ''}</p>
      </>
    );
  }
  if (end?.error) return <><h1>{name}</h1><p className="lead" role="alert">{end.error}</p>{state.facts.map((f, i) => <Fact key={i} label={f.label} value={f.value} sources={f.sources} />)}{again}</>;
  if (end?.profile) return <><h1>{end.profile.name}</h1>{notes}<Result profile={end.profile} />{again}</>;

  const pages = state.pages.slice(-6), facts = state.facts.map((f, i) => ({ ...f, id: `f${i}` })).slice(-6);   // the newest ones; the finished profile lists them all
  const at = STAGES.findIndex(([k]) => k === state.stage);
  return (
    <>
      <h1>Checking {name}</h1>
      <p className="sr" role="status">{STAGES[at]?.[1]}. {state.facts.length} facts checked.</p>
      {notes}
      <Ropes className="lab" links={[...pages.map((p) => [p.url, 'lens']), ...facts.map((f) => ['lens', f.id])]}>
        <section>
          <h2>{state.pages.length} {state.pages.length === 1 ? 'page' : 'pages'}</h2>
          {pages.map((p) => <div className="found in" key={p.url}><span data-node={p.url}><a href={p.url} target="_blank" rel="noreferrer">{p.title}</a><span className="flabel">{p.site}, {sourceDate(p)}</span></span></div>)}
        </section>
        <div className="lens" data-node="lens">
          <svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="136" /><circle className="ring" cx="150" cy="150" r="136" pathLength="100" strokeDasharray={`${Math.min(100, (seconds / 55) * 100)} 100`} /></svg>
          <strong>{state.facts.length}</strong><span>{state.facts.length === 1 ? 'fact' : 'facts'} checked</span><span className="flabel">{seconds} seconds</span>
        </div>
        <section>
          <h2>{state.dropped > 0 ? `${state.dropped} thrown out` : 'Facts'}</h2>
          {facts.map((f) => <div className="found in" key={f.id} data-node={f.id}><span className="flabel">{f.field}</span><strong>{f.value}</strong></div>)}
        </section>
      </Ropes>
      <ol className="steps">{STAGES.map(([k, t], i) => <li key={k} data-state={i < at ? 'done' : i === at ? 'now' : 'next'}>{t}</li>)}</ol>
    </>
  );
}
