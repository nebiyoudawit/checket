'use client';
import { useEffect } from 'react';

/**
 * Runs a canvas animation while it is on screen.
 * `make(canvas, context)` returns { size(width, height), draw(seconds) }.
 * Devices that ask for less motion get the same animation, slower.
 */
export default function useCanvas(ref, make, deps = []) {
  useEffect(() => {
    const cv = ref.current, c = cv.getContext('2d'), scene = make(cv, c);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let W = 0, H = 0, raf = 0, last = performance.now(), t = 0;
    const paint = () => { if (W && H) { c.clearRect(0, 0, W, H); scene.draw(t, W, H); } };
    const size = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      if (!W || !H) return;
      cv.width = W * d; cv.height = H * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      scene.size?.(W, H);
      paint();
    };
    const loop = (now) => {
      t += Math.min(0.1, (now - last) / 1000) * (calm.matches ? 0.7 : 1);
      last = now;
      paint();
      raf = requestAnimationFrame(loop);
    };
    const shape = new ResizeObserver(size);
    shape.observe(cv);
    scene.watch?.forEach((el) => shape.observe(el));
    document.fonts?.ready.then(size);
    size();
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(loop); }
    });
    seen.observe(cv);
    return () => { cancelAnimationFrame(raf); shape.disconnect(); seen.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export const NAVY = '#0f2747', GREEN = '#0b8f5a', GOLD = '#f2b632';
export const smooth = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };

/** A bundle of threads from one point to another, with beads running along it. */
export function rope(c, a, b, t, { down = false, count = 6, spread = 2.4, wide = 5, dashed = false, grown = 1, seed = 0, beads = true } = {}) {
  const [p0, q0] = down ? [a.y, a.x] : [a.x, a.y], [p1, q1] = down ? [b.y, b.x] : [b.x, b.y], long = p1 - p0;
  if (Math.abs(long) < 4) return;
  const sway = Math.min(9, Math.abs(long) / 14), turns = Math.max(3, Math.abs(long) / 34);
  const at = (j, u) => q0 + (j - (count - 1) / 2) * (spread + (wide - spread) * smooth(u)) + (q1 - q0) * smooth(u)
    + Math.sin(u * turns - t * 1.4 + seed) * (j % 2 ? 1 : -1) * sway * Math.sin(Math.PI * u);
  const steps = Math.max(12, Math.round(Math.abs(long) / 6));
  c.lineWidth = 2.6; c.lineCap = 'round';
  for (let j = 0; j < count; j++) {
    c.strokeStyle = dashed ? '#8fa0b2' : [NAVY, GREEN, GOLD][(seed + (j >> 1)) % 3];
    c.setLineDash(dashed ? [2, 8] : []);
    c.beginPath();
    for (let i = 0; i <= steps * grown; i++) { const u = i / steps, p = p0 + long * u, q = at(j, u); down ? c.lineTo(q, p) : c.lineTo(p, q); }
    c.stroke();
  }
  c.setLineDash([]);
  if (!beads || dashed || grown < 1) return;
  c.fillStyle = GREEN;
  for (let j = 0; j < count; j += 2) {
    const u = (t * 0.28 + j * 0.31 + seed * 0.17) % 1, p = p0 + long * u, q = at(j, u);
    c.globalAlpha = Math.min(1, u * 8, (1 - u) * 8);
    c.beginPath(); c.arc(down ? q : p, down ? p : q, 4.6, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
