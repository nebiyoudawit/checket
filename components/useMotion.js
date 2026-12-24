'use client';
import { useEffect, useState } from 'react';

const KEY = 'checket-motion', EVENT = 'checket-motion';

/** Follows the device's "reduce motion" setting, unless the person presses Play. */
export default function useMotion() {
  const [state, set] = useState({ reduced: false, playing: false });
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => {
      let on = false;
      try { on = localStorage.getItem(KEY) === 'on'; } catch { /* storage blocked: follow the device */ }
      set({ reduced: query.matches, playing: !query.matches || on });
    };
    read();
    query.addEventListener('change', read);
    window.addEventListener(EVENT, read);
    return () => { query.removeEventListener('change', read); window.removeEventListener(EVENT, read); };
  }, []);
  const toggle = () => {
    try { localStorage.setItem(KEY, state.playing ? 'off' : 'on'); } catch { /* nothing to remember */ }
    window.dispatchEvent(new Event(EVENT));
  };
  return { ...state, toggle };
}

export function PlayButton({ motion }) {
  if (!motion.reduced) return null; // only people whose device turns motion off need it
  return (
    <button type="button" className="play" onClick={motion.toggle}>
      <svg viewBox="0 0 14 16" width="13" height="15" aria-hidden="true">
        {motion.playing ? <path d="M1 1h4v14H1zM9 1h4v14H9z" fill="#0b8f5a" /> : <path d="M1 1L13 8L1 15Z" fill="#0b8f5a" />}
      </svg>
      {motion.playing ? 'Pause animation' : 'Play animation'}
    </button>
  );
}
