import { clamp, ramp } from "./ease";
import { mix } from "./lessonVisuals";

type Turn = { lo: number; hi: number; t: number; from: number; to: number; clock: number; length: number; held: boolean };
type Options = { pages: number; ratio: number; start: number; load: (page: number) => Promise<ImageBitmap>; onPage: (page: number) => void; onZoom: (zoom: number) => void; onTurn: () => void };

const PAPER = "#f6f1e6", STRIPS = 56, KEEP = 16;

/** The angle along a turning page, from the spine (s = 0) to its edge (s = 1). The edge goes first, so the paper bends. */
const angle = (t: number, s: number) => Math.PI * ramp(t * 1.55 - 0.55 * (1 - s), 0, 1);
/** Where the edge of the page is, from 1 (flat on the right) to -1 (flat on the left). */
const edge = (t: number) => {
  let x = 0;
  for (let i = 0; i < STRIPS; i++) x += Math.cos(angle(t, (i + 0.5) / STRIPS)) / STRIPS;
  return x;
};

/** A paper book on a canvas. Wide screens show two pages, narrow ones show one.
 *  "at" counts the sheets that have been turned. */
export function openBook(canvas: HTMLCanvasElement, o: Options) {
  const c = canvas.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const images = new Map<number, ImageBitmap>(), asked = new Set<number>();
  let w = 0, h = 0, single = false, pw = 0, ph = 0, at = 0, turn: Turn | null = null, frame = 0, last = 0, closed = false;
  let zoom = 1, ox = 0, oy = 0;

  const most = () => (single ? o.pages - 1 : Math.floor(o.pages / 2));
  const right = (a: number) => (single ? a + 1 : 2 * a + 1);
  const left = (a: number) => (single ? 0 : 2 * a); // 0 means there is no page
  const real = (n: number) => n >= 1 && n <= o.pages;
  const place = (page: number) => Math.min(most(), Math.max(0, single ? page - 1 : Math.floor(page / 2)));
  const page = (a = at) => (single ? a + 1 : Math.max(1, 2 * a));

  const fetchPage = async (n: number) => {
    if (!real(n) || images.has(n) || asked.has(n)) return;
    asked.add(n);
    try {
      const image = await o.load(n);
      if (closed) return image.close();
      images.set(n, image);
      // Forgets the pages that are furthest away.
      const here = page();
      [...images.keys()].sort((a, b) => Math.abs(b - here) - Math.abs(a - here)).slice(0, Math.max(0, images.size - KEEP)).forEach((k) => {
        images.get(k)!.close();
        images.delete(k);
      });
      wake();
    } finally {
      asked.delete(n);
    }
  };
  /** The open pages first, then the ones on either side. */
  const prepare = async (a = at) => {
    await Promise.allSettled([left(a), right(a)].map(fetchPage));
    if (a === at && !closed) for (const near of [a + 1, a - 1, a + 2]) await Promise.allSettled([left(near), right(near)].map(fetchPage));
  };

  const spine = () => {
    if (single) return (w - pw) / 2;
    // A closed book lies in the middle.
    const shift = (a: number) => (a === 0 ? -0.5 : real(right(a)) ? 0 : 0.5);
    return w / 2 + (turn ? mix(shift(turn.lo), shift(turn.hi), ramp(turn.t, 0, 1)) : shift(at)) * pw;
  };

  const sheet = (n: number, x: number, y: number, side: 1 | -1) => {
    c.fillStyle = PAPER;
    c.fillRect(x, y, pw, ph);
    const image = images.get(n);
    if (image) c.drawImage(image, x, y, pw, ph);
    // The page dips towards the spine.
    const dip = c.createLinearGradient(side > 0 ? x : x + pw, 0, side > 0 ? x + pw * 0.16 : x + pw * 0.84, 0);
    dip.addColorStop(0, "rgba(30,20,10,0.38)");
    dip.addColorStop(0.18, "rgba(30,20,10,0.15)");
    dip.addColorStop(1, "rgba(30,20,10,0)");
    c.fillStyle = dip;
    c.fillRect(x, y, pw, ph);
  };
  /** The edges of the pages underneath */
  const stack = (x: number, y: number, side: 1 | -1, share: number) => {
    const thick = Math.round(share * Math.min(13, pw * 0.028));
    for (let i = thick; i > 0; i--) {
      c.fillStyle = i % 2 ? "#e9e1d0" : "#c9bfab";
      c.fillRect(side > 0 ? x + i : x - i, y + i * 0.35, pw, ph);
    }
  };

  const leaf = (x0: number, y: number, k: Turn) => {
    const front = images.get(right(k.lo)), back = images.get(left(k.hi));
    const far = pw * 3.4, cy = y + ph / 2, step = pw / STRIPS;
    let x = 0, z = 0;
    const project = () => {
      const scale = far / (far - z);
      return { x: x0 + x * scale, scale };
    };
    // Strips meet on whole pixels. Otherwise their edges show as fine lines.
    const grid = Math.min(devicePixelRatio, 2.5) * zoom, snap = (v: number) => Math.round(v * grid) / grid;
    let a = project();
    for (let i = 0; i < STRIPS; i++) {
      const s = i / STRIPS, bend = angle(k.t, s + 0.5 / STRIPS);
      x += Math.cos(bend) * step;
      z += Math.sin(bend) * step;
      const b = project(), facing = b.x >= a.x;
      const from = snap(Math.min(a.x, b.x)), wide = snap(Math.max(a.x, b.x)) - from, tall = ph * (a.scale + b.scale) * 0.5, top = cy - tall / 2;
      a = b;
      if (!wide) continue;
      c.fillStyle = PAPER;
      c.fillRect(from, top, wide, tall);
      const image = facing ? front : back;
      if (image) {
        const part = image.width / STRIPS;
        c.drawImage(image, facing ? i * part : image.width - (i + 1) * part, 0, part, image.height, from, top, wide, tall);
      }
      // Light comes from the upper left, so a rising page is in its own shade and a falling one catches light.
      const lift = Math.sin(bend);
      c.fillStyle = facing ? `rgba(30,20,10,${lift * 0.34 + (1 - s) ** 8 * 0.25})` : `rgba(30,20,10,${lift * 0.2 + (1 - s) ** 8 * 0.25})`;
      c.fillRect(from, top, wide, tall);
    }
  };

  const draw = () => {
    const density = Math.min(devicePixelRatio, 2.5);
    c.setTransform(density, 0, 0, density, 0, 0);
    c.clearRect(0, 0, w, h);
    c.translate(w / 2 + ox, h / 2 + oy);
    c.scale(zoom, zoom);
    c.translate(-w / 2, -h / 2);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    const x = spine(), y = (h - ph) / 2, lo = turn ? turn.lo : at, hi = turn ? turn.hi : at;
    const under = { left: left(lo), right: right(hi) }, read = turn ? mix(turn.lo, turn.hi, turn.t) / most() : at / Math.max(1, most());

    // The book's own shadow on the table
    const x1 = real(under.left) ? x - pw : x, x2 = real(under.right) ? x + pw : x;
    if (x2 > x1) {
      c.save();
      c.shadowColor = "rgba(0,0,0,0.65)";
      c.shadowBlur = 44 * density;
      c.shadowOffsetY = 20 * density;
      c.fillStyle = PAPER;
      c.fillRect(x1, y, x2 - x1, ph);
      c.restore();
    }
    if (real(under.right)) {
      stack(x, y, 1, 1 - read);
      sheet(under.right, x, y, 1);
    }
    if (real(under.left)) {
      stack(x - pw, y, -1, read);
      sheet(under.left, x - pw, y, -1);
    }
    if (!turn) return;
    // The turning page darkens what lies below it.
    const e = edge(turn.t), high = Math.sin(Math.PI * turn.t);
    for (const side of [1, -1] as const) {
      if (!real(side > 0 ? under.right : under.left)) continue;
      const reach = clamp(side * e + 0.28 * high) * pw;
      if (reach <= 0) continue;
      const shade = c.createLinearGradient(x, 0, x + side * reach, 0);
      shade.addColorStop(0, `rgba(20,12,5,${0.42 * high})`);
      shade.addColorStop(0.75, `rgba(20,12,5,${0.2 * high})`);
      shade.addColorStop(1, "rgba(20,12,5,0)");
      c.fillStyle = shade;
      c.fillRect(side > 0 ? x : x - reach, y, reach, ph);
    }
    leaf(x, y, turn);
  };

  const settle = (a: number) => {
    turn = null;
    at = a;
    o.onPage(page());
    void prepare();
  };
  const tick = (now: number) => {
    frame = 0;
    if (closed) return;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    if (turn && !turn.held) {
      turn.clock += dt;
      const k = clamp(turn.clock / turn.length);
      turn.t = mix(turn.from, turn.to, ramp(k, 0, 1));
      if (k >= 1) settle(turn.to ? turn.hi : turn.lo);
    }
    draw();
    if (turn && !turn.held) wake();
  };
  const wake = () => {
    if (frame || closed) return;
    if (!turn || turn.clock === 0) last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const release = (to: 0 | 1) => {
    if (!turn) return;
    o.onTurn();
    turn = { ...turn, held: false, from: turn.t, to, clock: 0, length: calm.matches ? 0.01 : 0.3 + 0.6 * Math.abs(to - turn.t) };
    wake();
  };
  const finish = () => turn && settle(turn.held ? at : turn.to ? turn.hi : turn.lo);
  const go = async (a: number) => {
    finish();
    const to = Math.min(most(), Math.max(0, a));
    if (to === at) return;
    if (Math.abs(to - at) > 1) {
      // A long jump waits a moment for its pages, so the visitor does not land on blank paper.
      const here = at;
      await Promise.race([Promise.allSettled([left(to), right(to)].map(fetchPage)), new Promise((r) => setTimeout(r, 1500))]);
      if (closed || turn || at !== here) return;
    }
    if (zoom > 1) [ox, oy] = [limit((home() - w / 2) * (1 - zoom), w), limit(Infinity, h)];
    const ahead = to > at;
    turn = { lo: Math.min(at, to), hi: Math.max(at, to), t: ahead ? 0 : 1, from: 0, to: 0, clock: 0, length: 1, held: true };
    release(ahead ? 1 : 0);
  };

  /** Where enlarging starts. On a phone this puts the left column of a page on the screen. */
  const home = () => (single ? w * 0.17 : w / 2);
  /** Keeps the enlarged book on the screen. */
  const limit = (v: number, size: number) => {
    const spare = ((zoom - 1) * size) / 2;
    return Math.min(spare, Math.max(-spare, v));
  };
  const setZoom = (z: number, px = w / 2, py = h / 2) => {
    const next = Math.min(5, Math.max(1, z)), k = next / zoom;
    ox = (px - w / 2) * (1 - k) + ox * k;
    oy = (py - h / 2) * (1 - k) + oy * k;
    zoom = next;
    [ox, oy] = [limit(ox, w), limit(oy, h)];
    o.onZoom(zoom);
    wake();
  };

  /* Fingers and mouse: drag a page over, tap a side, pinch to enlarge, drag to look around. */
  const fingers = new Map<number, { x: number; y: number }>();
  let grab: { x: number; y: number; moved: boolean; v: number; time: number } | null = null, pinch = 0;
  const point = (e: PointerEvent | WheelEvent) => {
    const box = canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const gap = () => {
    const [a, b] = [...fingers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, point(e));
    if (fingers.size === 2) {
      if (turn?.held) release(turn.t > 0.5 ? 1 : 0);
      grab = null;
      pinch = gap().d;
    } else if (fingers.size === 1) {
      if (turn) finish();
      grab = { ...point(e), moved: false, v: 0, time: e.timeStamp };
    }
  };
  const move = (e: PointerEvent) => {
    const before = fingers.get(e.pointerId), p = point(e);
    if (!before) return;
    fingers.set(e.pointerId, p);
    if (fingers.size === 2) {
      const g = gap();
      setZoom((zoom * g.d) / (pinch || g.d), g.x, g.y);
      pinch = g.d;
      return;
    }
    if (!grab) return;
    if (!grab.moved && Math.hypot(p.x - grab.x, p.y - grab.y) < 7) return;
    const first = !grab.moved;
    grab.moved = true;
    if (zoom > 1) {
      ox = limit(ox + p.x - before.x, w);
      oy = limit(oy + p.y - before.y, h);
      return wake();
    }
    const x = spine();
    if (first) {
      const ahead = single ? p.x < grab.x : grab.x > x;
      if (ahead ? at < most() : at > 0) turn = { lo: ahead ? at : at - 1, hi: ahead ? at + 1 : at, t: ahead ? 0 : 1, from: 0, to: 0, clock: 0, length: 1, held: true };
    }
    if (!turn?.held) return;
    grab.v = grab.v * 0.6 + ((p.x - before.x) / Math.max(1, e.timeStamp - grab.time)) * 0.4;
    grab.time = e.timeStamp;
    // The page follows: find the turn that puts its edge under the finger.
    const want = Math.min(1, Math.max(-1, single ? (turn.lo === at ? 1 : -1) + ((p.x - grab.x) / pw) * 1.6 : (p.x - x) / pw));
    let a = 0, b = 1;
    for (let i = 0; i < 18; i++) {
      const m = (a + b) / 2;
      if (edge(m) > want) a = m;
      else b = m;
    }
    turn.t = a;
    wake();
  };
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return;
    const g = grab;
    grab = null;
    if (!g || fingers.size) return;
    if (turn?.held) return release(Math.abs(g.v) > 0.35 ? (g.v < 0 ? 1 : 0) : turn.t > 0.5 ? 1 : 0);
    if (g.moved || e.type === "pointercancel") return;
    // An enlarged book turns only at the sides of the screen.
    if (zoom > 1) {
      if (g.x < w * 0.12) void go(at - 1);
      else if (g.x > w * 0.88) void go(at + 1);
      return;
    }
    void go(at + (single ? (g.x > w * 0.35 ? 1 : -1) : g.x > spine() ? 1 : -1));
  };
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const p = point(e);
      setZoom(zoom * Math.exp(-e.deltaY * 0.004), p.x, p.y);
    } else if (zoom > 1) {
      e.preventDefault();
      ox = limit(ox - e.deltaX, w);
      oy = limit(oy - e.deltaY, h);
      wake();
    }
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", wheel, { passive: false });

  let ready = false;
  const fit = () => {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const here = ready ? page() : o.start;
    finish();
    [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const density = Math.min(devicePixelRatio, 2.5);
    [canvas.width, canvas.height] = [Math.round(w * density), Math.round(h * density)];
    single = w / h < o.ratio * 1.45;
    pw = Math.min((w - (single ? 24 : 56)) / (single ? 1 : 2), (h - 28) * o.ratio);
    ph = pw / o.ratio;
    at = place(here);
    ready = true;
    setZoom(1);
    o.onPage(page());
    void prepare();
    draw();
  };
  const watch = new ResizeObserver(fit);
  watch.observe(canvas);

  return {
    next: () => void go((turn ? (turn.to ? turn.hi : turn.lo) : at) + 1),
    back: () => void go((turn ? (turn.to ? turn.hi : turn.lo) : at) - 1),
    goTo: (n: number) => void go(place(n)),
    larger: () => (zoom > 1 ? setZoom(zoom * 1.25) : setZoom(single ? 2.4 : 1.25, home(), 0)),
    smaller: () => setZoom(zoom / 1.25 < (single ? 2 : 1.1) ? 1 : zoom / 1.25),
    /** Moves an enlarged book up or down. */
    slide: (by: number) => {
      oy = limit(oy - by * h, h);
      wake();
    },
    close: () => {
      closed = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("wheel", wheel);
      images.forEach((i) => i.close());
      images.clear();
    },
  };
}
export type OpenBook = ReturnType<typeof openBook>;
