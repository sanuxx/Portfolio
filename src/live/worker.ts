import * as THREE from "three";
import { ramp } from "../lib/ease";
import { agents } from "./agents";
import { code } from "./code";
import { type Model, studio, type Triple } from "./kit";
import { modules } from "./modules";
import { order } from "./order";
import type { FromWorker, ToWorker } from "./protocol";
import { support } from "./support";
import { wheel } from "./wheel";
import type { LiveName, Mood } from "./words";

/* Runs every live scene away from the page's main thread, so preparing and drawing them never
   holds up scrolling. There are two drawing surfaces that take turns: at most two scenes are on
   screen, the open one and the one opening through it, and neighbours never share a surface. */

const models: Record<LiveName, (scene: THREE.Scene) => Model> = { agents, support, code, modules, wheel, order };
/** page: the scene's background colour in globals.css. floor and shadow: its light and dark side in 3D. */
const tones = {
  lime: { page: "#f0f8c4", floor: "#e3efa0", shadow: "#4a5418" },
  lavender: { page: "#ddd5f3", floor: "#cfc4f2", shadow: "#372c66" },
  peach: { page: "#f5d1b8", floor: "#f3c7a6", shadow: "#6f3f1c" },
};
/** Moves the subject right in widescreen, as in the pictures. */
const SHIFT = 0.19;

type Frame = Extract<ToWorker, { type: "frame" }>;
type Entry = {
  id: string; surface: number; model: Model; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  base: THREE.Vector3; pivot: THREE.Vector3; facing: THREE.Quaternion; mood: Mood; since: number; near: number;
};

const tell = (message: FromWorker) => postMessage(message);
const entries = new Map<string, Entry>();
const studios = new Map<string, THREE.Texture>();
const pointer = { x: 0, y: 0 };
const turn = new THREE.Quaternion();
const angle = new THREE.Euler(0, 0, 0, "YXZ");
let renderers: THREE.WebGLRenderer[] = [];
let showing: (string | undefined)[] = [];
let size: Extract<ToWorker, { type: "size" }> | undefined;
let state: Frame = { type: "frame", x: 0, y: 0, seen: [] };
let sharpness = 1.75;
let queue: Promise<unknown> = Promise.resolve();
let time = 0, last = 0, slow = 0, counted = 0, running = false;

function start(canvases: OffscreenCanvas[]) {
  renderers = canvases.map((canvas) => {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap;
    renderer.shadowMap.autoUpdate = false;
    canvas.addEventListener("webglcontextlost", () => tell({ type: "failed" }));
    return renderer;
  });
}

function build({ id, live, tone: name, surface }: Extract<ToWorker, { type: "add" }>): Entry {
  const tone = tones[name];
  const scene = new THREE.Scene();
  if (!studios.has(name)) studios.set(name, studio(tone.floor));
  scene.environment = studios.get(name)!;
  scene.environmentIntensity = 0.92;
  scene.background = new THREE.Color(tone.page);
  const key = new THREE.DirectionalLight("#fffaf0", 1.3);
  key.position.set(5, 12, -5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 9;
  key.shadow.blurSamples = 20;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -11, right: 8, top: 11, bottom: -9, near: 1, far: 34 });
  const model = models[live](scene);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: tone.shadow, opacity: model.shade ?? 0.17 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(key, floor);
  const camera = new THREE.PerspectiveCamera(model.view.fov, 16 / 9, 1, 60);
  camera.position.set(...model.view.from);
  camera.lookAt(...model.view.at);
  return {
    id, surface, model, scene, camera,
    base: camera.position.clone(), pivot: new THREE.Vector3(...model.pivot), facing: camera.quaternion.clone(),
    mood: "waiting", since: 0, near: 0,
  };
}

/** The same framing as the pictures, which cover their box. */
function fit() {
  if (!size) return;
  const { width: w, height: h, tall, density } = size;
  const ratio = tall ? 0.8 : 16 / 9;
  const fw = Math.max(w, h * ratio), fh = fw / ratio;
  for (const renderer of renderers) {
    renderer.setPixelRatio(Math.min(sharpness, density));
    renderer.setSize(w, h, false);
  }
  for (const { id, camera, model, base, facing } of entries.values()) {
    camera.aspect = ratio;
    camera.setViewOffset(fw, fh, (fw - w) / 2 - (tall ? 0 : SHIFT * fw), (fh - h) / 2, w, h);
    camera.position.copy(base);
    camera.quaternion.copy(facing);
    camera.updateMatrixWorld();
    const spot = (p: Triple) => {
      const v = new THREE.Vector3(...p).project(camera);
      return [(v.x / 2 + 0.5) * w, (0.5 - v.y / 2) * h];
    };
    const [x, y] = spot(model.press.at);
    const [nx, ny] = spot(model.note);
    const far = base.distanceTo(new THREE.Vector3(...model.press.at));
    const r = (model.press.r / far / Math.tan((camera.fov * Math.PI) / 360)) * (fh / 2);
    tell({ type: "spots", id, spots: { x, y, r, nx, ny } });
  }
  showing = []; // Resizing clears a surface.
}

/** Scenes are prepared one at a time, in page order. */
function add(message: Extract<ToWorker, { type: "add" }>) {
  queue = queue.then(async () => {
    const entry = build(message);
    await renderers[entry.surface].compileAsync(entry.scene, entry.camera);
    entries.set(entry.id, entry);
    fit();
    draw(entry, { open: 1, next: 0, free: 1, hover: false }, 0.016); // Sends its shapes and textures to the graphics card.
    showing[entry.surface] = undefined;
    tell({ type: "ready", id: entry.id });
    await new Promise((ok) => setTimeout(ok, 150)); // Room for the page to draw before the next one.
  }).catch((error) => {
    console.warn("A 3D scene could not start:", error);
    tell({ type: "failed", id: message.id });
  });
}

function set(entry: Entry, mood: Mood) {
  if (entry.mood === mood) return;
  entry.mood = mood;
  tell({ type: "mood", id: entry.id, mood });
}

function draw(entry: Entry, stage: { open: number; next: number; free: number; hover: boolean }, delta: number) {
  const { model, camera, base, pivot, facing, scene } = entry;
  const renderer = renderers[entry.surface];
  entry.near += ((stage.hover ? 1 : 0) - entry.near) * (1 - Math.exp(-delta * 12));
  entry.since += delta;
  if (entry.mood === "running" && entry.since > model.runs) set(entry, "done");
  // Scrolling on pushes too, as the camera goes through.
  const moved = model.update({ time, delta, mood: entry.mood, since: entry.since, held: ramp(stage.next, 0, 0.12), hover: entry.near });
  const fresh = showing[entry.surface] !== entry.id;
  if (moved || fresh) renderer.shadowMap.needsUpdate = true;
  // Swings in while the scene opens, follows the pointer, and is back in place for the next doorway.
  const arrive = 1 - ramp(stage.open, 0.1, 1);
  angle.set((pointer.y * 0.07 - arrive * 0.12) * stage.free, (-pointer.x * 0.09 + Math.sin(time * 0.4) * 0.02 + arrive * 0.75) * stage.free, 0);
  turn.setFromEuler(angle);
  camera.position.copy(base).sub(pivot).applyQuaternion(turn).add(pivot);
  camera.quaternion.copy(turn).multiply(facing);
  renderer.render(scene, camera);
  showing[entry.surface] = entry.id;
  return fresh;
}

/** Slow devices get a softer image first, and the pictures if that is not enough. */
function judge(ms: number) {
  if (ms > 250) return; // A pause, not a slow frame
  counted++;
  slow += ms;
  if (counted < 50) return;
  const average = slow / counted;
  slow = counted = 0;
  if (average < 34) return;
  if (sharpness > 1) {
    sharpness = 1;
    fit();
  } else if (average > 50) tell({ type: "failed" });
}

function loop(now: number) {
  const delta = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
  time += delta;
  const k = 1 - Math.exp(-delta * 4);
  pointer.x += (state.x - pointer.x) * k;
  pointer.y += (state.y - pointer.y) * k;
  for (const entry of entries.values()) {
    const stage = state.seen.find((s) => s.id === entry.id);
    if (stage) {
      if (draw(entry, stage, delta)) tell({ type: "drawn", id: entry.id });
    } else if (entry.mood !== "waiting") {
      entry.model.reset?.();
      set(entry, "waiting"); // Ready for the next visit
    }
  }
  if (last) judge(now - last);
  running = state.seen.length > 0;
  last = running ? now : 0;
  if (running) requestAnimationFrame(loop);
}

addEventListener("message", ({ data }: MessageEvent<ToWorker>) => {
  try {
    if (data.type === "start") start(data.canvases);
    if (data.type === "add") add(data);
    if (data.type === "size") {
      size = data;
      fit();
    }
    if (data.type === "frame") {
      state = data;
      if (!running) {
        running = true;
        requestAnimationFrame(loop);
      }
    }
    if (data.type === "press") {
      const entry = entries.get(data.id);
      if (!entry || entry.mood === "running") return;
      entry.since = 0;
      entry.model.begin?.();
      set(entry, "running");
    }
  } catch (error) {
    console.warn("The 3D scenes could not start:", error);
    tell({ type: "failed" });
  }
});
