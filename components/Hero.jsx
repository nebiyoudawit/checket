'use client';
import { useMemo, useRef, useState } from 'react';
import { buildIndex, search } from '../lib/search.mjs';
import Logo from './Logo';
import Threads from './Threads';

const key = (r) => r.item.id ?? `list-${r.item.no}`;

function Badge({ company }) {
  return (
    <span className={`badge ${company.logoOn === 'dark' ? 'dark' : ''}`}>
      {company.logo ? <img src={company.logo} alt="" /> : company.name[0]}
    </span>
  );
}

export default function Hero({ companies, taxpayers }) {
  const index = useMemo(() => buildIndex(companies, taxpayers.companies), [companies, taxpayers]);
  const facts = companies.reduce((n, c) => n + c.facts, 0);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [picked, setPicked] = useState(null); // a search result, or 'none'
  const boxRef = useRef(null), startRef = useRef(null);

  const results = useMemo(() => search(index, text), [index, text]);
  const showList = open && !picked && results.length > 0;

  const pick = (r) => { setPicked(r); setText(r.item.name); setOpen(false); setActive(-1); };
  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (picked && picked !== 'none') return;
    if (active >= 0 && results[active]) return pick(results[active]);
    if (results.length === 1) return pick(results[0]);
    if (results.length) return setOpen(true);   // several fit: let the person choose
    setPicked('none');
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { setOpen(false); setPicked(null); setActive(-1); }
    if (!showList) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((active + 1) % results.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active <= 0 ? results.length - 1 : active - 1); }
  };

  return (
    <div className="page">
      <Threads boxRef={boxRef} startRef={startRef} />
      <header><Logo /></header>
      <main>
        <h1>Know who <br />you&rsquo;re dealing with</h1>
        <p className="count" ref={startRef}>{facts} facts about {companies.length} companies so far. Every one has a source.</p>
        <div className="searchwrap" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
          <form ref={boxRef} onSubmit={submit} role="search">
            <label htmlFor="q">Company name</label>
            <input
              id="q" type="text" autoComplete="off" spellCheck="false" maxLength={120}
              placeholder="Company, or የድርጅት ስም" value={text}
              role="combobox" aria-expanded={showList} aria-controls="results" aria-autocomplete="list"
              aria-activedescendant={showList && active >= 0 ? `r${active}` : undefined}
              onChange={(e) => { setText(e.target.value); setPicked(null); setOpen(true); setActive(-1); }}
              onFocus={() => setOpen(true)} onKeyDown={onKey}
            />
            <button type="submit">Check</button>
          </form>

          {showList && (
            <ul id="results" role="listbox" aria-label="Matching companies" className="panel">
              {results.map((r, i) => (
                <li key={key(r)} id={`r${i}`} role="option" aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => pick(r)}>
                  <Badge company={r.item} />
                  <span className="who"><strong>{r.item.name}</strong>{r.item.nameAm && <span lang="am">{r.item.nameAm}</span>}</span>
                  <span className="tag">{r.kind === 'profile' ? r.item.sector : `${r.item.level} taxpayer`}</span>
                </li>
              ))}
            </ul>
          )}

          <div aria-live="polite">
            {picked && picked !== 'none' && (
              <section className="panel card">
                <div className="cardhead">
                  <Badge company={picked.item} />
                  <span className="who"><strong>{picked.item.name}</strong>{picked.item.nameAm && <span lang="am">{picked.item.nameAm}</span>}</span>
                </div>
                {picked.kind === 'profile' ? (
                  <p><b>{picked.item.facts} facts</b> from {picked.item.sources} sources. {picked.item.notFound} things we looked for and did not find. The full company page is not ready yet.</p>
                ) : (
                  <p><b>{picked.item.level} taxpayer award, 2017 E.C.</b> From the <a href={taxpayers.source} target="_blank" rel="noreferrer">Ministry of Revenues newspaper</a>, 22 October 2025. We have not researched this company yet.</p>
                )}
              </section>
            )}
            {picked === 'none' && (
              <section className="panel card"><p><b>We don&rsquo;t have this company yet.</b> Check the spelling, or try its Amharic name.</p></section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
