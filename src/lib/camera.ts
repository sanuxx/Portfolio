/** A framing of a widescreen picture: centre x, centre y, and the width of the
 *  view. All are fractions of the picture. */
export type Focus = [x: number, y: number, width: number];

/** How far in the opening frame is on a tall screen. Matches .shot-picture in globals.css. */
const TALL_VIEW = 0.46;

export type Frame = { x: number; y: number; s: number };

/** Moves the picture, laid out in its opening frame, so that a focus point is in view.
 *  Leaves the left side (or the bottom, on tall screens) free for text. */
export function frameFor(focus: Focus | null, w: number, h: number, box: { left: number; top: number; width: number; height: number }): Frame {
  if (!focus) return { x: 0, y: 0, s: 1 };
  const [fx, fy, fw] = focus;
  const tall = h > w;
  if (tall) {
    const s = (TALL_VIEW / fw) * 1.05;
    return { s, x: w * 0.5 - box.left - fx * box.width * s, y: h * 0.33 - box.top - fy * box.height * s };
  }
  const s = Math.min(2.7, Math.max(1, (w / (fw * box.width)) * 0.92));
  const inside = (at: number, size: number, screen: number) => Math.min(0, Math.max(screen - size, at));
  const left = inside(w * 0.66 - fx * box.width * s, box.width * s, w);
  const top = inside(h * 0.5 - fy * box.height * s, box.height * s, h);
  return { s, x: left - box.left, y: top - box.top };
}

export const between = (a: Frame, b: Frame, k: number): Frame => {
  // Zooming at a steady rate looks like a camera; a straight line does not.
  const s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * k);
  const t = Math.abs(b.s - a.s) < 0.001 ? k : (s - a.s) / (b.s - a.s);
  return { s, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
};
