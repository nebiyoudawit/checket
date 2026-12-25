'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import PrintButton from './PrintButton';
import Ropes from './Ropes';
import { Cell, Fact, Source, Sources } from './Source';
import { showDate, sourceDate } from '../lib/dates.mjs';

const MAIN = 8; // the server sends the eight main details first

const STAGES = [['search', 'Searching the web'], ['read', 'Reading the pages'], ['check', 'Checking every fact']];

/** The logo, on a dark square when the picture itself is nearly white. */
function LiveLogo({ logo, name }) {
  const [dark, setDark] = useState(false), [failed, setFailed] = useState(0);
  const picture = [logo?.image, logo?.backup].filter(Boolean)[failed];
  if (logo?.status === 'looking') return <span className="livelogo looking">Looking for the logo</span>;
  if (logo?.status !== 'found' || !picture) return <span className="livelogo none">Logo not found</span>;
  const look = ({ target }) => {
    if (!target.src.startsWith('data:')) return; // a picture from another site cannot be measured
    const c = Object.assign(document.createElement('canvas'), { width: 40, height: 40 }).getContext('2d');
    c.drawImage(target, 0, 0, 40, 40);
    const d = c.getImageData(0, 0, 40, 40).data;
    let light = 0, seen = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 60) { seen += 1; if (d[i] + d[i + 1] + d[i + 2] > 690) light += 1; }
    setDark(seen > 0 && seen < 1500 && light / seen > 0.85);
  };
  return <figure className="livelogo"><span className={dark ? 'dark' : ''}><img src={picture} alt={`${name} logo`} referrerPolicy="no-referrer" onLoad={look} onError={() => setFailed(failed + 1)} /></span><figcaption>{(logo.icon || failed > 0) && 'Website icon. '}<Source s={logo.source} /></figcaption></figure>;
}

const State = ({ c }) => (c.status === 'looking' ? <span className="looking">Still looking</span> : c.status === 'not_applicable' ? <span className="nf">Doesn&rsquo;t apply. It has members or trustees, not an owner.</span> : c.status === 'could_not_check' ? <span className="nf">Could not check</span> : <Cell item={c} />);
const found = (c) => c.items.length > 0;

/** The profile as far as we have it. The same view is used while checking and when done. */
function Profile({ name, common, logo, children }) {
  const main = common.slice(0, MAIN), rest = common.slice(MAIN);
  return (
    <>
      <div className="livehead"><h1>{name}</h1><LiveLogo logo={logo} name={name} /></div>
      {children}
      <h2>Main details</h2>
      <div className="maingrid">{main.map((c) => <div key={c.key} data-state={c.status}><span className="flabel">{c.label}</span><State c={c} /></div>)}</div>
      <h2>More about it</h2>
      <dl>{rest.map((c) => <div key={c.key}><dt>{c.label}</dt><dd><State c={c} /></dd></div>)}</dl>
    </>
  );
}

const pick = (name) => `/check?name=${encodeURIComponent(name)}&sure=1`;
/** Says who the profile is about, and which other organisations have a similar name. */
const Others = ({ also }) => (also?.length ? <p className="note">Not the one you meant? See {also.map((n, i) => <span key={n}>{i > 0 && ', '}<Link prefetch={false} href={pick(n)}>{n}</Link></span>)}.</p> : null);

function Extras({ profile }) {
  const [all, setAll] = useState(false);
  return (
    <>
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

export default function LiveCheck({ name, sure = false }) {
  const [run, setRun] = useState(0);
  const [state, setState] = useState({ stage: 'search', pages: [], facts: [], problems: [], dropped: 0, common: [], logo: null, who: null, done: 0, doing: 'Starting' });
  const [end, setEnd] = useState(null);   // { profile } | { off, listed, award } | { error }
  const [seconds, setSeconds] = useState(0);
  const [opened, setOpened] = useState(false);   // false: the threads. true: the profile, still filling in
  const began = useRef(0);

  useEffect(() => {
    if (!name) return undefined;
    const stop = new AbortController();
    began.current = Date.now();
    setState({ stage: 'search', pages: [], facts: [], problems: [], dropped: 0, common: [], logo: null, who: null, done: 0, doing: 'Starting' });
    setEnd(null); setSeconds(0); setOpened(false);
    const clock = setInterval(() => setSeconds(Math.round((Date.now() - began.current) / 1000)), 250);
    let finished = false, pause = 0, shown = false;
    const openUp = () => { shown = true; setOpened(true); };
    // Never keep anyone waiting at the threads for more than a minute.
    let turn = setTimeout(openUp, 60000);
    const finish = (v) => { finished = true; clearInterval(clock); setEnd(v); };
    const take = (e) => {
      if (e.type === 'done') {
        finished = true; clearInterval(clock);
        pause = setTimeout(() => finish({ profile: e.profile }), e.profile.facts && !shown ? 2600 : 0);   // long enough to see the last facts arrive
        return undefined;
      }
      if (e.type === 'main_ready') { clearTimeout(turn); turn = setTimeout(openUp, shown ? 0 : 2600); return undefined; }
      if (e.type === 'choose') return finish({ choose: e.options });
      if (e.type === 'failed') return finish({ error: 'Something broke during this check.' });
      return setState((s) => {
        if (e.type === 'stage') return { ...s, stage: e.stage };
        if (e.type === 'page') return { ...s, pages: [...s.pages, e.page] };
        if (e.type === 'fact') return { ...s, facts: [...s.facts, e.fact] };
        if (e.type === 'dropped') return { ...s, dropped: s.dropped + 1 };
        if (e.type === 'so_far') return { ...s, common: e.common, logo: e.logo };
        if (e.type === 'who') return { ...s, who: e };
        if (e.type === 'progress') return { ...s, done: e.done, doing: e.text };
        if (e.type === 'problem') return { ...s, problems: [...s.problems, e.text] };
        return s;
      });
    };
    (async () => {
      try {
        const res = await fetch('/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, sure, again: run > 0 }), signal: stop.signal });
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
    return () => { stop.abort(); clearInterval(clock); clearTimeout(pause); clearTimeout(turn); };
  }, [name, sure, run]);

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
  if (end?.choose) {
    return (
      <>
        <h1>Which {name} did you mean?</h1>
        <p className="lead">This name fits more than one organisation. Pick one, so their facts never get mixed.</p>
        <ul className="choose">{end.choose.map((o) => <li key={o.name}><Link prefetch={false} href={pick(o.name)}><strong>{o.name}</strong><span>{[o.line, o.site].filter(Boolean).join('. ')}</span></Link></li>)}</ul>
        <p className="note">Not here? Type its full name in the search box above.</p>
      </>
    );
  }
  if (end?.error) return <><h1>{name}</h1><p className="lead" role="alert">{end.error}</p>{state.facts.map((f, i) => <Fact key={i} label={f.label} value={f.value} sources={f.sources} />)}{again}</>;
  if (end?.profile && !end.profile.facts && !problems.length) {
    return (
      <>
        <h1>{name}</h1>
        <p className="lead">We found nothing we can prove about this company. Check the spelling, or try its full or Amharic name. This doesn&rsquo;t mean the company doesn&rsquo;t exist.</p>
        {again}
        <Extras profile={end.profile} />
      </>
    );
  }
  if (end?.profile) {
    const { profile } = end, first = profile.common.slice(0, MAIN), main = first.filter(found).length, asked = first.filter((c) => c.status !== 'not_applicable').length;
    return (
      <>
        <Profile {...profile} name={profile.full_name ?? profile.name}>
          <p className="printonly">Built by CheckET{profile.checked_on ? ` on ${showDate(profile.checked_on)}` : ''} from public pages, using AI. No person has reviewed it. This is not a credit rating or legal advice. checket-g1mh.vercel.app</p>
          {profile.facts > 0 && <div className="noprint printrow"><PrintButton /></div>}
          <div className="noprint"><Others also={profile.also} /></div>
          <p className="lead">{profile.pages.length
            ? `Finished in ${profile.seconds} seconds from ${profile.pages.length} public ${profile.pages.length === 1 ? 'page' : 'pages'}. We found ${main} of the ${asked} main details, and ${profile.common.filter(found).length} of 20 facts in all.`
            : 'No public pages naming this company came back. Check the spelling, or try its Amharic name.'}</p>
          {notes}
        </Profile>
        <div className="noprint"><Extras profile={profile} />{again}</div>
      </>
    );
  }

  const pages = state.pages.slice(-6), facts = state.facts.map((f, i) => ({ ...f, id: `f${i}` })).slice(-6);   // the newest ones; the finished profile lists them all
  const at = STAGES.findIndex(([k]) => k === state.stage);
  const bar = (
    <div className="working">
      <div className="barline" role="progressbar" aria-label="Progress of this check" aria-valuemin={0} aria-valuemax={100} aria-valuenow={state.done}><i style={{ width: `${Math.max(3, state.done)}%` }} /></div>
      <p><strong role="status">{state.doing}</strong><span>{seconds} seconds</span></p>
    </div>
  );
  if (opened) {
    return (
      <Profile name={state.who?.name ?? name} common={state.common} logo={state.logo}>
        {bar}
        <p className="note">Still working. New facts appear here as soon as they are checked.</p>
        {notes}
      </Profile>
    );
  }
  return (
    <>
      <h1>Checking {state.who?.name ?? name}</h1>
      {bar}
      {notes}
      <Ropes className="lab" links={[...pages.map((p) => [p.url, 'lens']), ...facts.map((f) => ['lens', f.id])]}>
        <section>
          <h2>{state.pages.length} {state.pages.length === 1 ? 'page' : 'pages'}</h2>
          {pages.map((p) => <div className="found in" key={p.url}><span data-node={p.url}><a href={p.url} target="_blank" rel="noreferrer">{p.title}</a><span className="flabel">{p.site}, {sourceDate(p)}</span></span></div>)}
        </section>
        <div className="lens" data-node="lens">
          <svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="136" /><circle className="ring" cx="150" cy="150" r="136" pathLength="100" strokeDasharray={`${state.done} 100`} /></svg>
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
