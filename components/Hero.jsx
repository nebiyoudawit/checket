'use client';
import { useRef } from 'react';
import CompanySearch from './CompanySearch';
import { Nav } from './Header';
import Logo from './Logo';
import Threads from './Threads';
import useMotion, { PlayButton } from './useMotion';

export default function Hero({ facts, companies }) {
  const boxRef = useRef(null), startRef = useRef(null);
  const motion = useMotion();
  return (
    <div className="page">
      <Threads boxRef={boxRef} startRef={startRef} playing={motion.playing} />
      <header className="home"><Logo /><Nav /></header>
      <main className="hero">
        <h1>Know who <br />you&rsquo;re dealing with</h1>
        <p className="count" ref={startRef}>{facts} facts about {companies} companies so far. Every one has a source.</p>
        <CompanySearch boxRef={boxRef} />
      </main>
      <PlayButton motion={motion} />
    </div>
  );
}
