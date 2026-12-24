'use client';
import { useRef } from 'react';
import useCanvas, { GOLD, GREEN, NAVY } from './useCanvas';

const COLOURS = [NAVY, GREEN, GOLD];

/** One thread per main fact. Found facts are woven in; missing ones trail off as loose grey ends. */
export default function Weave({ found, className = '' }) {
  const ref = useRef(null);
  useCanvas(ref, (_, c) => {
    const order = [...found].sort((a, b) => Number(b) - Number(a));
    return {
      draw(t, W, H) {
        const pitch = H / (order.length + 2);
        c.lineCap = 'round'; c.lineWidth = 3;
        order.forEach((ok, k) => {
          const base = pitch * (k + 1.5), end = ok ? W + 6 : W * (0.18 + 0.09 * ((k * 5) % 4));
          c.strokeStyle = ok ? COLOURS[[0, 1, 2, 1, 0][Math.floor(k / 2) % 5]] : '#a9b6c4';
          c.setLineDash(ok ? [] : [2, 9]);
          c.beginPath();
          for (let x = -6; x <= end; x += 5) c.lineTo(x, base + Math.sin(x * 0.03 - t * 0.9) * (k % 2 ? 1 : -1) * pitch * (ok ? 1.4 : 0.8));
          c.stroke();
        });
        c.setLineDash([]);
      },
    };
  }, [found.join()]);
  return <canvas ref={ref} className={`weave ${className}`} aria-hidden="true" />;
}
