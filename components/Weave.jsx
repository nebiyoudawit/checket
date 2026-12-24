'use client';
import { useEffect, useRef } from 'react';
import useMotion from './useMotion';

const COLOURS = ['#0f2747', '#0b8f5a', '#f2b632'];

/** One thread per main fact. Found facts are woven in; missing ones trail off as loose grey ends. */
export default function Weave({ found }) {
  const ref = useRef(null);
  const { playing } = useMotion();
  useEffect(() => {
    const cv = ref.current, c = cv.getContext('2d');
    let W = 0, H = 0, raf = 0;
    const order = found.map((f, i) => [f, i]).sort((a, b) => Number(b[0]) - Number(a[0]));
    const draw = (t) => {
      c.clearRect(0, 0, W, H);
      const n = order.length, pitch = H / (n + 2);
      c.lineCap = 'round'; c.lineWidth = 3;
      order.forEach(([ok], k) => {
        const base = pitch * (k + 1.5);
        const end = ok ? W + 6 : W * (0.18 + 0.09 * ((k * 5) % 4));
        c.strokeStyle = ok ? COLOURS[[0, 1, 2, 1, 0][Math.floor(k / 2) % 5]] : '#a9b6c4';
        c.setLineDash(ok ? [] : [2, 9]);
        c.beginPath();
        for (let x = -6; x <= end; x += 5) {
          c.lineTo(x, base + Math.sin(x * 0.03 - t * 0.9) * (k % 2 ? 1 : -1) * pitch * (ok ? 1.4 : 0.8));
        }
        c.stroke();
      });
      c.setLineDash([]);
    };
    const size = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = W * d; cv.height = H * d;
      c.setTransform(d, 0, 0, d, 0, 0); draw(0);
    };
    const watch = new ResizeObserver(size); watch.observe(cv); size();
    const loop = (now) => { draw(now / 1000); raf = requestAnimationFrame(loop); };
    if (playing) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); watch.disconnect(); };
  }, [found, playing]);
  return <canvas ref={ref} className="weave" aria-hidden="true" />;
}
