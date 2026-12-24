'use client';
import { useEffect, useRef } from 'react';
import useMotion from './useMotion';

const COLOURS = ['#0f2747', '#0b8f5a', '#f2b632', '#0b8f5a'];

export default function GroupThreads({ name, children }) {
  const box = useRef(null), cvRef = useRef(null), root = useRef(null);
  const { playing } = useMotion();
  useEffect(() => {
    const cv = cvRef.current, c = cv.getContext('2d');
    let W = 0, H = 0, raf = 0, x0 = 0, y0 = 0, ends = [];
    const draw = (t) => {
      c.clearRect(0, 0, W, H); c.lineWidth = 2.6; c.lineCap = 'round';
      const total = ends.length * 6;
      ends.forEach(([x1, y1], m) => {
        for (let j = 0; j < 6; j++) {
          c.strokeStyle = COLOURS[(m + (j >> 1)) % 4];
          c.beginPath();
          for (let x = x0; x <= x1; x += 5) {
            const u = (x - x0) / (x1 - x0), e = u * u * (3 - 2 * u);
            c.lineTo(x, (y0 + (m * 6 + j - (total - 1) / 2) * 2.4) * (1 - e) + (y1 + (j - 2.5) * 5) * e + Math.sin(u * 14 - t * 1.1) * (j % 2 ? 1 : -1) * 6 * Math.sin(Math.PI * u));
          }
          c.stroke();
        }
      });
    };
    const size = () => {
      const b = box.current.getBoundingClientRect(), r = root.current.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
      x0 = r.right - b.left + 10; y0 = (r.top + r.bottom) / 2 - b.top;
      ends = [...box.current.querySelectorAll('[data-member]')].map((el) => { const q = (el.querySelector('img') || el).getBoundingClientRect(); return [q.left - b.left - 10, (q.top + q.bottom) / 2 - b.top]; });
      draw(0);
    };
    const watch = new ResizeObserver(size); watch.observe(box.current); size(); document.fonts?.ready.then(size);
    const loop = (now) => { draw(now / 1000); raf = requestAnimationFrame(loop); };
    if (playing) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); watch.disconnect(); };
  }, [playing]);
  return (
    <section className="group" ref={box}>
      <canvas ref={cvRef} aria-hidden="true" />
      <h2 ref={root}>{name}</h2>
      <div className="members">{children}</div>
    </section>
  );
}
