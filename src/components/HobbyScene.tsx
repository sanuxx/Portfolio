"use client";
import { asset } from "@/lib/hosting";
import { useEffect, useRef } from "react";
import type { HobbyScene as Name } from "@/content/library";
import { clamp } from "@/lib/ease";
import { createMeadow } from "@/lib/meadow";
import { type Frame, useCanvas } from "@/lib/useCanvas";

type Shape = "w" | "m"; // Wide and tall screens have their own pictures
type Get = (name: string) => HTMLImageElement | null;
type Scene = { pictures: (shape: Shape) => string[]; draw: (f: Frame, get: Get, shape: Shape) => void; dispose?: () => void };

const shapeOf = (w: number, h: number): Shape => (w / h < 0.8 ? "m" : "w");

/** Fills the canvas with a picture, like object-fit: cover. x and y say which part stays in view. */
function cover(p: HTMLImageElement, w: number, h: number, x = 0.5, y = 0.5, zoom = 1) {
  const k = Math.max(w / p.naturalWidth, h / p.naturalHeight) * zoom;
  const [pw, ph] = [p.naturalWidth * k, p.naturalHeight * k];
  return [(w - pw) * x, (h - ph) * y, pw, ph] as const;
}

/** A camera in front of a city at night. Moving across the picture turns the focus ring from one to the other. */
function lights(): Scene {
  let far = 0.5, fx = 0.7, fy = 0.5;
  const city = [0, 1, 2, 3, 4], body = [0, 1, 2];
  return {
    pictures: (s) => [...city.map((i) => `city-${s}-${i}`), ...body.map((i) => `camera-${s}-${i}`)],
    draw({ c, w, h, t, dt, pointer, still }, get, s) {
      const ease = still ? 1 : 1 - Math.exp(-dt * 4);
      const x = pointer ? pointer.x / w : 0.5 - Math.sin(t * 0.45) * 0.34, y = pointer ? pointer.y / h : 0.5 - Math.sin(t * 0.45) * -0.1;
      const goal = clamp((0.68 - x) / 0.4);
      far += (goal * goal * (3 - 2 * goal) - far) * ease;
      fx += (x - fx) * ease;
      fy += (y - fy) * ease;

      const back = city.map((i) => get(`city-${s}-${i}`)), front = body.map((i) => get(`camera-${s}-${i}`));
      const blur = (1 - far) * (city.length - 1), i = Math.min(Math.floor(blur), city.length - 2);
      // A lens also zooms a little while it focuses
      const layer = (p: HTMLImageElement | null, alpha: number, zoom: number, move: number) => {
        if (!p || alpha <= 0) return;
        const [px, py, pw, ph] = cover(p, w, h, 0.5, s === "w" ? 1 : 0.5, zoom);
        c.globalAlpha = alpha;
        c.drawImage(p, px - (fx - 0.5) * move, py, pw, ph);
      };
      layer(back[i] ?? back[4], 1, 1.04 + (1 - far) * 0.03, 10);
      layer(back[i + 1], blur - i, 1.04 + (1 - far) * 0.03, 10);
      const soft = far * (body.length - 1), j = Math.min(Math.floor(soft), body.length - 2);
      layer(front[j + 1], Math.min(1, (soft - j) * 4), 1.05, 26);
      layer(front[j], 1 - (soft - j), 1.05, 26);
      c.globalAlpha = 1;

      // The viewfinder. It turns lime when something is sharp.
      const unit = Math.min(w, h), [a, b] = [unit * 0.13, unit * 0.09], [mx, my] = [fx * w, fy * h];
      c.strokeStyle = Math.abs(far - 0.5) > 0.47 ? "#d4f05c" : "#faf9f7";
      c.lineWidth = 1.5;
      c.beginPath();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        c.moveTo(mx + sx * a, my + sy * b * 0.55);
        c.lineTo(mx + sx * a, my + sy * b);
        c.lineTo(mx + sx * a * 0.7, my + sy * b);
      }
      c.stroke();
    },
  };
}

/** Real hills with grass in front. The wind comes and goes, and the cursor parts the grass. */
function meadow(): Scene {
  let grass: ReturnType<typeof createMeadow> | undefined;
  return {
    pictures: (s) => [`hills-${s}`, "grass"],
    draw({ c, w, h, t, dt, pointer, still }, get, s) {
      const hills = get(`hills-${s}`), plants = get("grass");
      if (!hills) return;
      c.drawImage(hills, ...cover(hills, w, h, 0.5, 0.6));
      if (!plants) return;
      if (grass === undefined) grass = createMeadow(plants);
      if (!grass) return;
      grass.paint({ w, h, t, dt, pointer, still, density: Math.min(devicePixelRatio, 1.5) });
      c.drawImage(grass.canvas, 0, 0, w, h);
    },
    dispose() {
      grass?.dispose();
      grass = undefined;
    },
  };
}

// Where each string starts (bridge) and ends (nut) in the picture, as a share of its width and height
const STRINGS: Record<Shape, [number, number, number, number][]> = {
  w: [[0.8187, 0.3937, 0.1905, 0.3766], [0.8185, 0.3642, 0.1918, 0.3582], [0.8172, 0.329, 0.1922, 0.3369], [0.8165, 0.2964, 0.1922, 0.3186]],
  m: [[0.4418, 0.8063, 0.4646, 0.2013], [0.4789, 0.8068, 0.4871, 0.2021], [0.5231, 0.8061, 0.5132, 0.2021], [0.5643, 0.8061, 0.5357, 0.2018]],
};

/** The strings of a real instrument. The cursor plucks them, and otherwise they play by themselves. */
function strings(): Scene {
  const rows = [9.2, 7.3, 8.2, 10.4].map((tone, i) => ({ tone, thick: [1, 1.5, 1.3, 0.9][i], force: 0, centre: 0.3, age: 9 }));
  let before: Frame["pointer"] = null, next = 0.4, turn = 0;
  return {
    pictures: (s) => [`ukulele-${s}`],
    draw({ c, w, h, t, dt, pointer, still }, get, s) {
      const picture = get(`ukulele-${s}`);
      if (!picture) return;
      const [px, py, pw, ph] = cover(picture, w, h, s === "w" ? 0.72 : 0.5, s === "w" ? 0.35 : 0);
      c.drawImage(picture, px, py, pw, ph);
      const lines = STRINGS[s].map(([x1, y1, x2, y2]) => {
        const a = [px + x1 * pw, py + y1 * ph], d = [(x2 - x1) * pw, (y2 - y1) * ph], long = Math.hypot(d[0], d[1]);
        return { a, d, long, n: [-d[1] / long, d[0] / long] };
      });
      // Which side of the string, and how far along it
      const see = (l: (typeof lines)[number], p: { x: number; y: number }) => {
        const [x, y] = [p.x - l.a[0], p.y - l.a[1]];
        return { side: x * l.n[0] + y * l.n[1], along: (x * l.d[0] + y * l.d[1]) / l.long ** 2 };
      };
      if (still) rows.forEach((r, i) => Object.assign(r, { force: 0.5, age: 0.1 * (i + 1), centre: 0.3 }));
      else if (pointer && before) rows.forEach((r, i) => {
        const now = see(lines[i], pointer), was = see(lines[i], before!);
        if (now.side * was.side < 0 && now.along > 0 && now.along < 1) Object.assign(r, { force: Math.min(1, 0.45 + Math.abs(now.side - was.side) / 50), centre: Math.min(0.92, Math.max(0.08, now.along)), age: 0 });
      });
      before = pointer && { ...pointer };
      if (!pointer && !still && t > next) {
        Object.assign(rows[[3, 2, 1, 0, 1, 2, 3, 1][turn++ % 8]], { force: 0.6, centre: 0.26, age: 0 });
        next = t + (turn % 4 ? 0.42 : 1.1);
      }

      const unit = ph / (s === "w" ? 1100 : 1500);
      c.lineCap = "round";
      rows.forEach((r, i) => {
        r.age += dt;
        const { a, d, n } = lines[i];
        const swing = r.force * Math.exp(-r.age * 1.3) * 9 * unit;
        const path = (k: number, dx = 0, dy = 0) => {
          c.beginPath();
          for (let q = 0; q <= 40; q++) {
            const u = q / 40, hill = u < r.centre ? u / r.centre : (1 - u) / (1 - r.centre);
            // First the bend of the pluck, then the round shape of a ringing string
            const bend = (Math.sin(u * Math.PI) * 0.75 + hill * 0.25) * k;
            c.lineTo(a[0] + d[0] * u + n[0] * bend + dx, a[1] + d[1] * u + n[1] * bend + dy);
          }
          c.stroke();
        };
        const wide = 1.9 * r.thick * unit;
        // Its shadow on the wood
        c.strokeStyle = "rgba(12,4,2,0.42)";
        c.lineWidth = wide * 1.5;
        path(0, -3 * unit, 6 * unit);
        // The eye sees a fast string as a soft band that is brightest at its two edges
        const spread = Math.min(1, swing / (1.4 * unit));
        if (spread > 0.03) {
          c.strokeStyle = `rgba(255,232,205,${0.16 * spread})`;
          c.lineWidth = wide * 1.1;
          for (let k = -4; k <= 4; k++) path((swing * k) / 4);
          c.strokeStyle = `rgba(255,240,220,${0.34 * spread})`;
          c.lineWidth = wide * 0.7;
          path(swing);
          path(-swing);
        }
        const now = Math.cos(r.age * r.tone * 6) * swing;
        c.strokeStyle = `rgba(214,196,176,${0.95 - 0.55 * spread})`;
        c.lineWidth = wide;
        path(now);
        c.strokeStyle = `rgba(255,250,240,${0.75 - 0.4 * spread})`;
        c.lineWidth = wide * 0.35;
        path(now, 0.3 * unit, -0.4 * unit);
      });
    },
  };
}

function waves(): Scene {
  const draw = ({ c, w, h, t, pointer }: Frame) => {
    for (let i = 0; i < 26; i++) {
      const k = i / 25;
      c.strokeStyle = `rgba(21,21,20,${0.12 + k * 0.5})`;
      c.lineWidth = 1.4;
      c.beginPath();
      for (let x = 0; x <= w + 12; x += 12) {
        const u = x / w;
        const lift = pointer ? Math.exp(-(((x - pointer.x) / 150) ** 2)) * 34 * (1 - k) : 0;
        c.lineTo(x, h * (0.32 + k * 0.62) + Math.sin(u * 5 + t * 0.5 + k * 4) * h * 0.045 + Math.sin(u * 11 - t * 0.35 + k * 9) * h * 0.015 - lift);
      }
      c.stroke();
    }
  };
  return { pictures: () => [], draw };
}

const makers: Record<Name, () => Scene> = { lights, meadow, strings, waves };

export function HobbyScene({ scene }: { scene: Name }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const made = useRef<Scene>(null);
  const pictures = useRef(new Map<string, HTMLImageElement | null>());
  const redraw = useCanvas(ref, (f) => {
    const s = shapeOf(f.w, f.h);
    (made.current ??= makers[scene]()).draw(f, (name) => pictures.current.get(name) ?? null, s);
  });
  const again = useRef(redraw);
  useEffect(() => {
    again.current = redraw;
  });
  useEffect(() => {
    const canvas = ref.current!, all = pictures.current;
    let near = false;
    const load = () => {
      if (!near) return;
      for (const name of (made.current ??= makers[scene]()).pictures(shapeOf(canvas.clientWidth, canvas.clientHeight))) {
        if (all.has(name)) continue;
        all.set(name, null);
        const p = new Image();
        p.src = asset(`/life/${name}.webp`);
        p.decode().then(() => {
          all.set(name, p);
          canvas.dataset.ready = "";
          again.current();
        }, () => all.delete(name));
      }
    };
    // The pictures start to load one and a half screens ahead
    const watch = new IntersectionObserver((e) => {
      near = e.at(-1)!.isIntersecting;
      load();
    }, { rootMargin: "150%" });
    watch.observe(canvas);
    const resize = new ResizeObserver(load);
    resize.observe(canvas);
    return () => {
      watch.disconnect();
      resize.disconnect();
      made.current?.dispose?.();
      made.current = null;
    };
  }, [scene]);
  return <canvas ref={ref} className="hobby-scene" data-pictures={scene === "waves" ? undefined : ""} aria-hidden="true" />;
}
