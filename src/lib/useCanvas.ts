import { type RefObject, useEffect, useRef } from "react";

export type Frame = {
  c: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** Seconds since the drawing started. Stays at a fixed moment with reduced motion. */
  t: number;
  /** Seconds since the last frame */
  dt: number;
  /** The mouse or finger inside the canvas, or null */
  pointer: { x: number; y: number } | null;
  still: boolean;
};

/** Draws on a canvas while it is on screen. With reduced motion it draws once, and again on resize.
 *  The returned function asks for a new still picture, for example after a step changes. */
export function useCanvas(ref: RefObject<HTMLCanvasElement | null>, draw: (frame: Frame) => void) {
  const latest = useRef(draw);
  const redraw = useRef(() => {});
  useEffect(() => {
    latest.current = draw;
  });
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d");
    if (!c) return;
    const quiet = matchMedia("(prefers-reduced-motion: reduce)");
    let pointer: Frame["pointer"] = null;
    let id = 0, last = 0, t = 0, near = false;

    const paint = (dt: number) => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const density = Math.min(devicePixelRatio, 2);
      const [pw, ph] = [Math.round(w * density), Math.round(h * density)];
      if (canvas.width !== pw || canvas.height !== ph) [canvas.width, canvas.height] = [pw, ph];
      c.setTransform(density, 0, 0, density, 0, 0);
      c.clearRect(0, 0, w, h);
      latest.current({ c, w, h, t: quiet.matches ? 4 : t, dt, pointer: quiet.matches ? null : pointer, still: quiet.matches });
    };
    const loop = (now: number) => {
      const dt = Math.min(Math.max(0, now - last) / 1000, 0.05); // The first frame can be older than "last"
      last = now;
      t += dt;
      paint(dt);
      id = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(id);
      if (!near) return;
      last = performance.now();
      if (quiet.matches) paint(0);
      else id = requestAnimationFrame(loop);
    };
    redraw.current = () => {
      if (quiet.matches) paint(0);
    };
    const watch = new IntersectionObserver((entries) => {
      const e = entries.at(-1)!; // The newest: several can arrive together
      near = e.isIntersecting;
      start();
    }, { rootMargin: "10%" });
    watch.observe(canvas);
    const resize = new ResizeObserver(() => redraw.current());
    resize.observe(canvas);
    // Listens on the window, because text and links lie over the canvas.
    const move = (e: PointerEvent) => {
      if (!near) return;
      const box = canvas.getBoundingClientRect();
      const x = e.clientX - box.left, y = e.clientY - box.top;
      pointer = x >= 0 && y >= 0 && x <= box.width && y <= box.height ? { x, y } : null;
    };
    const leave = () => (pointer = null);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    quiet.addEventListener("change", start);
    document.fonts.ready.then(() => redraw.current());
    return () => {
      cancelAnimationFrame(id);
      watch.disconnect();
      resize.disconnect();
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      quiet.removeEventListener("change", start);
    };
  }, [ref]);
  return () => void redraw.current();
}
