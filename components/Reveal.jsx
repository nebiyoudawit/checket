'use client';
import { useEffect, useRef } from 'react';

/** Plays the small growing animations inside it when it scrolls into view. */
export default function Reveal({ className = '', children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.classList.add('wait');
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.replace('wait', 'seen'); watch.disconnect(); } }, { threshold: 0.2 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${className}`}>{children}</div>;
}
