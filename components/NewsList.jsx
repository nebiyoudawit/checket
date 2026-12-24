'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Sources } from './Source';

export default function NewsList({ items }) {
  const [show, setShow] = useState('All');
  const list = items.filter((i) => show === 'All' || i.kind === show);
  return (
    <>
      <div className="tabs">{['All', 'News', 'Jobs'].map((k) => <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)}>{k}</button>)}</div>
      <ul className="events">
        {list.map((i) => <li key={i.id + i.when + i.text}><span className="when">{i.when}</span><div><Link href={`/company/${i.id}`}>{i.company}</Link><p>{i.text}</p><Sources list={i.sources} /></div></li>)}
      </ul>
    </>
  );
}
