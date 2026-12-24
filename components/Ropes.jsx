'use client';
import { useRef } from 'react';
import useCanvas, { rope } from './useCanvas';

/**
 * Draws bundles of threads between the elements inside it.
 * links: [[from, to, open]], where the names match data-node attributes. Open links are dotted.
 */
export default function Ropes({ links, className = '', children }) {
  const cv = useRef(null), box = useRef(null);
  useCanvas(cv, (_, c) => {
    let spots = [];
    const find = (n) => [...box.current.querySelectorAll('[data-node]')].find((el) => el.dataset.node === n)?.getBoundingClientRect();
    return {
      watch: [box.current],
      size() {
        const o = box.current.getBoundingClientRect(), out = {};
        spots = links.flatMap(([a, b, open]) => {
          const p = find(a), q = find(b);
          if (!p || !q) return [];
          const down = q.left < p.right + 24, n = out[a] = (out[a] ?? -1) + 1, all = links.filter((l) => l[0] === a).length, shift = (n - (all - 1) / 2) * 13;
          const mid = (r) => [(r.left + r.right) / 2 - o.left, (r.top + r.bottom) / 2 - o.top];
          return [{
            down, open,
            a: down ? { x: mid(p)[0] + shift, y: p.bottom - o.top + 6 } : { x: p.right - o.left + 10, y: mid(p)[1] + shift },
            b: down ? { x: mid(q)[0], y: q.top - o.top - 6 } : { x: q.left - o.left - 10, y: mid(q)[1] },
          }];
        });
      },
      draw(t) { spots.forEach((s, i) => rope(c, s.a, s.b, t, { down: s.down, dashed: s.open, seed: i })); },
    };
  }, [JSON.stringify(links)]);
  return <div className={`ropes ${className}`} ref={box}><canvas ref={cv} aria-hidden="true" />{children}</div>;
}
