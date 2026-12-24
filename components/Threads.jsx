'use client';
import { useEffect, useRef } from 'react';

const COLOURS = ['#0f2747', '#0b8f5a', '#f2b632'];
const PATTERN = [0, 1, 2, 1, 0, 0];
const COUNT = 34;

const ease = (v) => {
  v = Math.min(1, Math.max(0, v));
  return v * v * v * (v * (v * 6 - 15) + 10);
};

// Loose threads run into the search box and come out woven.
// On wide screens they run left to right, on phones top to bottom.
export default function Threads({ boxRef, startRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const cv = canvasRef.current;
    const c = cv.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let W = 0, H = 0, geo = null, raf = 0;

    const draw = (t) => {
      const { down, start, enter, leave, end, mid, across } = geo;
      const span = enter - start;
      const pitch = Math.min(11, across / (COUNT + 1));   // gap between woven threads
      const loose = Math.min(17, across / COUNT);         // spread of the loose ends
      const wave = down ? 0.4 : 1;
      const at = (i, p) => {
        const o = i - (COUNT - 1) / 2;
        if (p < enter) {
          const f = ease(1 - (p - start) / span);
          const s = ((i * 13) % COUNT) - (COUNT - 1) / 2;
          return mid + s * 1.6 + f * (s * loose + (Math.sin(p * 0.011 + i * 1.7 + t * 0.7) * 46 + Math.sin(p * 0.023 - i * 2.3 - t * 0.9) * 20) * wave);
        }
        if (p > leave) {
          const u = p - leave, f = ease(u / 190);
          return mid + o * 1.6 * (1 - f) + f * (o * pitch + Math.sin(u * 0.045 - t * 1.1) * (i % 2 ? 1 : -1) * pitch * 1.55);
        }
        return mid + o * 1.6;
      };
      const line = (i, from, to, step) => {
        c.beginPath();
        for (let p = from; p <= to; p += step) down ? c.lineTo(at(i, p), p) : c.lineTo(p, at(i, p));
        c.stroke();
      };
      const fades = COLOURS.map((k) => {
        const g = down ? c.createLinearGradient(0, start, 0, enter) : c.createLinearGradient(start, 0, enter, 0);
        g.addColorStop(0, down ? '#cdd6e000' : '#cdd6e0');
        g.addColorStop(0.55, '#b4c0cd');
        g.addColorStop(1, k);
        return g;
      });

      c.clearRect(0, 0, W, H);
      c.lineCap = 'round';
      c.lineWidth = down ? 2.4 : 3;
      for (let i = 0; i < COUNT; i++) {
        const k = PATTERN[Math.floor(i / 2) % 6];
        c.strokeStyle = fades[k];
        line(i, start, enter + 6, 6);
        c.strokeStyle = COLOURS[k];
        line(i, leave - 6, end + 6, 5);
      }
      c.fillStyle = '#0b8f5a';
      for (let i = 0; i < COUNT; i += 2) {
        const v = (t * 0.16 + i * 0.37) % 1;
        const p = start + v * span, a = at(i, p);
        c.globalAlpha = Math.min(1, v * (down ? 2 : 6));
        c.beginPath();
        c.arc(down ? a : p, down ? p : a, down ? 4 : 5.5, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    };

    const loop = (now) => { draw(now / 1000); raf = requestAnimationFrame(loop); };
    const measure = () => {
      const area = cv.getBoundingClientRect(), box = boxRef.current.getBoundingClientRect(), text = startRef.current.getBoundingClientRect();
      W = area.width; H = area.height;
      if (!W || !H) return;
      const d = Math.min(2, window.devicePixelRatio || 1);
      cv.width = W * d; cv.height = H * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      const down = W < 760;
      geo = down
        ? { down, start: text.bottom - area.top + 4, enter: box.top - area.top + 8, leave: box.bottom - area.top - 8, end: H, mid: W / 2, across: W }
        : { down, start: -4, enter: box.left - area.left + 16, leave: box.right - area.left - 16, end: W, mid: box.top - area.top + box.height / 2, across: H };
      draw(performance.now() / 1000);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      measure();
      if (!still.matches) raf = requestAnimationFrame(loop);
    };

    const watch = new ResizeObserver(measure);
    watch.observe(cv);
    watch.observe(boxRef.current);
    still.addEventListener('change', run);
    document.fonts?.ready.then(measure);
    run();
    return () => { cancelAnimationFrame(raf); watch.disconnect(); still.removeEventListener('change', run); };
  }, [boxRef, startRef]);

  return <canvas ref={canvasRef} className="threads" aria-hidden="true" />;
}
