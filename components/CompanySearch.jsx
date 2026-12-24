'use client';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import companies from '../data/companies.json';
import taxpayers from '../data/taxpayers.json';
import { buildIndex, search } from '../lib/search.mjs';
import Badge from './Badge';

const index = buildIndex(companies, taxpayers.companies);
const hrefOf = (r) => (r.kind === 'profile' ? `/company/${r.item.id}` : `/check?name=${encodeURIComponent(r.item.name)}`);

export default function CompanySearch({ boxRef, compact = false, id = 'q' }) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrap = useRef(null);
  const results = useMemo(() => search(index, text), [text]);
  const typed = text.trim();
  // The last choice always offers to check the typed name, in case none of the matches is the right company.
  const options = typed ? [...results, { kind: 'live', item: { name: typed } }] : [];
  const showList = open && options.length > 0;

  const go = (r) => {
    setOpen(false); setActive(-1); setText('');
    router.push(r.kind === 'live' ? `/check?name=${encodeURIComponent(r.item.name)}` : hrefOf(r));
  };
  const submit = (e) => {
    e.preventDefault();
    if (!typed) return;
    if (active >= 0) return go(options[active]);
    if (results.length === 1 || !results.length) return go(options[0]);
    setOpen(true); // several fit: let the person choose
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { setOpen(false); setActive(-1); }
    if (!showList) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((active + 1) % options.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active <= 0 ? options.length - 1 : active - 1); }
  };

  return (
    <div ref={wrap} className={`searchwrap ${compact ? 'compact' : ''}`} onBlur={(e) => { if (!wrap.current.contains(e.relatedTarget)) setOpen(false); }}>
      <form ref={boxRef} onSubmit={submit} role="search">
        <label htmlFor={id}>Company name</label>
        <input
          id={id} type="text" autoComplete="off" spellCheck="false" maxLength={120}
          placeholder="Company, or የድርጅት ስም" value={text}
          role="combobox" aria-expanded={showList} aria-controls={`${id}-list`} aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${id}-${active}` : undefined}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)} onKeyDown={onKey}
        />
        <button type="submit">Check</button>
      </form>
      {showList && (
        <ul id={`${id}-list`} role="listbox" aria-label="Matching companies" className="panel">
          {options.map((r, i) => (
            <li key={r.kind + (r.item.id ?? r.item.no ?? '')} id={`${id}-${i}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => go(r)}>
              {r.kind === 'live' ? (
                <span className="who"><strong>{results.length ? 'None of these? ' : 'Not in CheckET yet. '}Check “{typed}” live</strong></span>
              ) : (
                <>
                  <Badge company={r.item} />
                  <span className="who"><strong>{r.item.name}</strong>{r.item.nameAm && <span lang="am">{r.item.nameAm}</span>}</span>
                  <span className="tag">{r.kind === 'profile' ? r.item.sector : `${r.item.level} taxpayer`}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
