'use client';
import { useEffect, useRef, useState } from 'react';
import { threads } from '../lib/pictures.mjs';
import useCanvas, { smooth } from './useCanvas';

const COLOURS = [[15, 39, 71], [11, 143, 90], [242, 182, 50]];
const css = (c) => `rgb(${c.map(Math.round)})`;

/** 100 threads, 1% each, running from the company to its owners. With two tabs, they change hands between two moments. */
export default function OwnThreads({ shares, logo, name, dark, big = false }) {
  const { owners, tabs } = shares;
  const paint = owners.length === 2 ? [COLOURS[0], COLOURS[2]] : COLOURS;
  const cv = useRef(null), from = useRef(null), labels = useRef([]), stage = useRef(null);
  const [now, setNow] = useState(1);
  const goal = useRef(1), touched = useRef(false);
  const go = (n) => { goal.current = n; setNow(n); };

  // It switches by itself until someone picks a side.
  useEffect(() => {
    if (tabs.length < 2) return undefined;
    let seen = false;
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.4 });
    watch.observe(stage.current);
    const timer = setInterval(() => { if (seen && !touched.current) go(goal.current ? 0 : 1); }, 4500);
    return () => { watch.disconnect(); clearInterval(timer); };
  }, [tabs.length]);

  useCanvas(cv, (canvas, c) => {
    const { before, after } = threads(owners);
    let k = goal.current, last = 0, gap = 50, pitch = 3;
    const slots = (held) => {
      const at = [], mids = []; let y = 0;
      owners.forEach((_, g) => {
        const ids = held.flatMap((h, i) => (h === g ? [i] : [])).sort((a, b) => (before[a] === g ? 0 : 1) - (before[b] === g ? 0 : 1) || a - b);
        if (g) y += gap;
        const top = y;
        ids.forEach((i) => { at[i] = y; y += pitch; });
        mids[g] = ids.length ? (top + y - pitch) / 2 : top;
      });
      const half = (y - pitch) / 2;
      return { at: at.map((v) => v - half), mids: mids.map((v) => v - half) };
    };
    let A, B;
    return {
      size(W, H) { gap = Math.min(60, H * 0.12); pitch = (H * 0.86 - gap * (owners.length - 1)) / 100; B = slots(before); A = slots(after); },
      draw(t, W, H) {
        const dt = t - last; last = t;
        k += Math.sign(goal.current - k) * Math.min(Math.abs(goal.current - k), dt / 1.6);
        const frame = canvas.getBoundingClientRect(), logoBox = from.current.getBoundingClientRect();
        const els = labels.current, x0 = logoBox.right - frame.left + 12, x1 = els[0].getBoundingClientRect().left - frame.left - 14, cy = H / 2;
        const e = smooth(k), tall = els.map((el) => el.offsetHeight);
        const ys = owners.map((_, g) => cy + B.mids[g] + (A.mids[g] - B.mids[g]) * e);
        // keep the labels apart and inside the picture
        for (let g = ys.length - 1; g >= 0; g--) ys[g] = Math.min(ys[g], g === ys.length - 1 ? H - tall[g] / 2 : ys[g + 1] - (tall[g] + tall[g + 1]) / 2 - 10);
        for (let g = 0; g < ys.length; g++) ys[g] = Math.max(ys[g], g ? ys[g - 1] + (tall[g] + tall[g - 1]) / 2 + 10 : tall[g] / 2);
        els.forEach((el, g) => { el.style.transform = `translateY(${ys[g] - tall[g] / 2}px)`; });
        c.lineWidth = Math.max(1.3, pitch * 0.74); c.lineCap = 'round';
        let n = 0;
        for (let i = 0; i < 100; i++) {
          const moves = before[i] !== after[i], d = moves ? (n++ / 20) * 0.45 : 0;
          const v = moves ? smooth((k - (goal.current ? d : 0.45 - d)) / 0.55) : e;
          const y0 = cy + (i - 49.5) * Math.min(1.5, logoBox.height / 80), y1 = cy + B.at[i] + (A.at[i] - B.at[i]) * v;
          const p = paint[before[i]], q = paint[after[i]];
          c.strokeStyle = css(p.map((a, j) => a + (q[j] - a) * (moves ? v : 0)));
          c.beginPath();
          for (let x = x0; x <= x1; x += 8) {
            const u = (x - x0) / (x1 - x0);
            c.lineTo(x, y0 + (y1 - y0) * smooth(u * 1.12 - 0.04) + Math.sin(u * 9 + i * 0.35 - t * 1.1) * 7 * Math.sin(Math.PI * u));
          }
          c.lineTo(x1, y1); c.stroke();
        }
      },
    };
  });

  return (
    <div className={big ? 'own big' : 'own'}>
      <div className="ownbar">
        <span>Each thread is 1% of the company.</span>
        {tabs.length > 1 && <div className="switch" role="group" aria-label="Choose what to show">
          {tabs.map((t, i) => <button type="button" key={t} aria-pressed={now === i} onClick={() => { touched.current = true; go(i); }}>{t}</button>)}
        </div>}
      </div>
      <div className="ownstage" ref={stage}>
        <canvas ref={cv} aria-hidden="true" />
        <span className={dark ? 'ownlogo dark' : 'ownlogo'} ref={from}><img src={logo} alt={name} /></span>
        {owners.map((o, g) => {
          const sum = now ? o.worked : o.workedWas, sub = now ? o.note : o.noteWas ?? o.note;
          return (
            <div className="ownlabel" key={o.name} ref={(el) => { labels.current[g] = el; }}>
              <strong>{now ? o.now : o.was}%</strong>
              <b>{(!now && o.nameWas) || o.name}</b>
              {(sub || sum) && <span>{sub}{sum && <em>{sub ? ' ' : ''}(our subtraction)</em>}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
