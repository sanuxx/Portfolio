import { asset } from "./hosting";
import * as THREE from "three";
import { createCosmos, moments } from "./cosmos";
import { clamp, hold, ramp } from "./ease";
import { createTree } from "./tree";

/* "The road so far": the star falls to Sri Lanka as a seed, and a tree grows from it while the
   visitor scrolls. `tree.ts` draws the tree; this file ties it to the scrolling and the words. */

/** Starts the story. Returns a function that stops it and frees the graphics card. */
export async function startGrowing(section: HTMLElement, stage: HTMLElement, cancelled: () => boolean) {
  const signs = [...section.querySelectorAll<HTMLElement>("li")], words = [...section.querySelectorAll<HTMLElement>(".journey-moment")];
  const title = section.querySelector<HTMLElement>("h2")!, caption = section.querySelector<HTMLElement>(".journey-place"), last = section.querySelector<HTMLElement>(".journey-end")!;
  const lamps = [...section.querySelectorAll<HTMLElement>(".journey-light")];
  /** Screens of scrolling before the seed, and with the tree */
  const intro = Number(section.style.getPropertyValue("--intro")), along = signs.length * Number(section.style.getPropertyValue("--each"));

  const loader = new THREE.TextureLoader();
  const load = async (name: string, colour: boolean, repeat = true) => {
    const map = await loader.loadAsync(asset(`/${name}.webp`));
    if (colour) map.colorSpace = THREE.SRGBColorSpace;
    if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    return map;
  };
  const [tree, cosmos] = await Promise.all([createTree(load, lamps.length), createCosmos(load)]);
  const maps = [...tree.maps, ...cosmos.maps];
  if (cancelled()) { maps.forEach((m) => m.dispose()); return () => {}; }

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  // Asking for errors makes the graphics card wait, so that is only done while developing
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  // The light of the falling star, which fills the screen and fades to show the seed
  const flash = document.createElement("div");
  flash.className = "journey-flash";
  stage.prepend(canvas, flash);

  const mouse = { x: 0, y: 0 }, look = { x: 0, y: 0 };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = 1 - (e.clientY / window.innerHeight) * 2;
  };
  window.addEventListener("pointermove", move, { passive: true });

  let screens: number | null = null, frame = 0, before = 0, time = 0, quality = Math.min(devicePixelRatio, 1.5), slow = 0, resting = false, lit = false;
  const size = new THREE.Vector2(), end = signs.length - 1;

  const draw = (dt: number) => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.getSize(size);
    if (size.x !== w || size.y !== h || renderer.getPixelRatio() !== quality) {
      renderer.setPixelRatio(quality);
      renderer.setSize(w, h, false);
    }
    const box = section.getBoundingClientRect();
    const goal = clamp(-box.top / Math.max(1, box.height - h)) * (intro + along);
    resting = screens !== null && Math.abs(goal - screens) < 0.0006;
    screens = screens === null ? goal : screens + (goal - screens) * (1 - Math.exp(-dt * 6));
    time += dt;

    const q = clamp(screens / intro);
    flash.style.opacity = (q < moments.road ? ramp(q, 0.893, moments.road - 0.006) : 1 - ramp(q, moments.road + 0.004, 1)).toFixed(3);
    if (caption) caption.style.opacity = hold(q, moments.strike + 0.005, moments.strike + 0.03, 0.9, 0.92).toFixed(3);
    if (q < moments.road) {
      for (const e of [...signs, ...words, ...lamps, title, last]) e.style.opacity = "0";
      cosmos.pose(q, w, h, time, quality);
      renderer.render(cosmos.scene, cosmos.camera);
      return;
    }

    // 0 is the first stop, 1 the second. It starts before the first and ends past the last.
    const at = -0.6 + (signs.length + 0.55) * clamp((screens - intro) / along);
    const k = Math.floor(at), f = at - k;
    // Slower at a stop, and faster between two
    const place = k >= end ? at : k + f * 0.4 + ramp(f, 0, 1) * 0.6;
    // The tree's life has five parts, however many stops there are
    const age = place <= 0 ? place : place <= end ? (place / Math.max(1, end)) * 4 : 4 + ramp(place, end + 0.25, end + 0.8);
    look.x += (mouse.x - look.x) * (1 - Math.exp(-dt * 2.5));
    look.y += (mouse.y - look.y) * (1 - Math.exp(-dt * 2.5));

    let shade = 0;
    signs.forEach((sign, n) => {
      const away = n - place, show = 1 - ramp(Math.abs(away), 0.17, 0.3);
      shade = Math.max(shade, show);
      sign.style.opacity = show.toFixed(3);
      sign.style.transform = `translateY(${(away * h * 0.16).toFixed(1)}px)`;
    });
    const done = ramp(place, end + 0.55, end + 0.8);
    words.forEach((word) => {
      const away = Number(word.dataset.at) - place;
      const show = 1 - ramp(Math.abs(away), 0.05, 0.1);
      shade = Math.max(shade, show * 0.7);
      word.style.opacity = show.toFixed(3);
      word.style.transform = `translateY(${(away * h * 0.5).toFixed(1)}px)`;
    });
    title.style.opacity = (ramp(q, 0.97, 1) * (1 - ramp(at, -0.34, -0.2))).toFixed(3);
    last.style.opacity = done.toFixed(3);
    last.style.transform = `translateY(${((1 - done) * 5).toFixed(2)}svh)`;
    tree.render(renderer, { age, w, h, time, quality, mouse: look, shade: Math.max(shade, done) * 0.6 });
    // The moments that made the tree are lights in it now
    if (done > 0 || lit) {
      const spots = tree.lights().map((p) => ({ x: Math.min(w - 52, Math.max(52, p.x * w)), y: p.y * h }));
      // Names that would cover each other move apart
      spots.forEach((p, n) => { for (const o of spots.slice(0, n)) if (Math.abs(o.x - p.x) < 110 && Math.abs(o.y - p.y) < 30) p.y = o.y + 30; });
      spots.forEach((p, n) => {
      const e = lamps[n];
      e.style.opacity = ramp(place, end + 0.6 + n * 0.025, end + 0.72 + n * 0.025).toFixed(3);
      e.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      });
    }
    lit = done > 0;
  };

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const gap = now - before;
    before = now;
    draw(Math.min(gap / 1000, 0.05));
    // Fewer pixels on a slower computer
    if (gap < 200) slow = Math.max(0, slow + (gap > 21 ? 1 : -0.4));
    if (slow > 24 && quality > 0.6 && !resting) { quality *= 0.84; slow = 0; }
  };
  const watch = new IntersectionObserver((entries) => {
    const e = entries.at(-1)!; // The newest: several can arrive together
    cancelAnimationFrame(frame);
    if (e.isIntersecting) { before = performance.now(); frame = requestAnimationFrame(loop); }
  }, { rootMargin: "10%" });
  const stop = () => {
    cancelAnimationFrame(frame);
    watch.disconnect();
    window.removeEventListener("pointermove", move);
    for (const all of [...tree.scenes, cosmos.scene]) all.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    });
    maps.forEach((m) => m.dispose());
    tree.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    flash.remove();
    delete stage.dataset.ready;
    for (const e of [...signs, ...words, title, last, ...lamps, caption]) for (const p of ["opacity", "transform"]) e?.style.removeProperty(p);
  };
  // Sent to the graphics card now, so that nothing stops halfway
  maps.forEach((m) => renderer.initTexture(m));
  await Promise.all([...tree.scenes, cosmos.scene].map((s) => renderer.compileAsync(s, tree.camera)));
  if (cancelled()) { stop(); return () => {}; }
  tree.render(renderer, { age: 4, w: 64, h: 64, time: 0, quality: 1, mouse, shade: 0 });
  draw(0);
  watch.observe(section);
  stage.dataset.ready = "";
  return stop;
}
