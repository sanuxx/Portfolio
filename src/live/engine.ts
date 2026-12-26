import type { Project } from "@/content/types";
import { stages } from "@/lib/live";
import type { FromWorker, ToWorker } from "./protocol";
import type { Mood } from "./words";

export type Hooks = { hover: { current: boolean }; onReady: () => void; onMood: (mood: Mood) => void; onFail: () => void };
type Entry = { el: HTMLElement; hooks: Hooks; surface: number; ready: boolean };

/** The page's side of the live scenes: it places the two surfaces, and src/live/worker.ts draws on them. */
class Engine {
  private worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  private canvases = [0, 1].map(() => document.createElement("canvas"));
  private entries = new Map<string, Entry>();
  private pointer = { x: 0, y: 0 };
  private busy = false;
  private frame = 0;
  private watch = new ResizeObserver(() => this.measure());
  stopped = false;

  constructor() {
    const canvases = this.canvases.map((c) => c.transferControlToOffscreen());
    this.send({ type: "start", canvases }, canvases);
    this.worker.addEventListener("message", ({ data }: MessageEvent<FromWorker>) => this.hear(data));
    this.worker.addEventListener("error", () => this.fail());
    addEventListener("pointermove", this.move, { passive: true });
    this.frame = requestAnimationFrame(this.loop);
  }

  private send(message: ToWorker, transfer: Transferable[] = []) {
    this.worker.postMessage(message, transfer);
  }

  private hear(message: FromWorker) {
    if (this.stopped) return;
    if (message.type === "failed" && !message.id) return this.fail();
    const entry = this.entries.get(message.id!);
    if (!entry) return;
    if (message.type === "failed") entry.hooks.onFail();
    if (message.type === "mood") entry.hooks.onMood(message.mood);
    if (message.type === "spots") for (const [name, value] of Object.entries(message.spots)) entry.el.style.setProperty(`--${name}`, `${value.toFixed(1)}px`);
    if (message.type === "ready") {
      entry.ready = true;
      entry.hooks.onReady();
    }
    if (message.type === "drawn") {
      const canvas = this.canvases[entry.surface];
      if (canvas.parentElement === entry.el) canvas.dataset.shown = "";
    }
  }

  private move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    this.pointer = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
  };

  private measure() {
    const box = [...this.entries.values()].find(({ el }) => el.clientWidth && el.clientHeight)?.el;
    if (box) this.send({ type: "size", width: box.clientWidth, height: box.clientHeight, tall: matchMedia("(orientation: portrait)").matches, density: devicePixelRatio });
  }

  private loop = () => {
    this.frame = requestAnimationFrame(this.loop);
    const seen = [];
    for (const [id, { el, hooks, surface, ready }] of this.entries) {
      const stage = stages.get(id);
      if (!ready || !stage || stage.open <= 0 || stage.next >= 1) continue;
      const canvas = this.canvases[surface];
      if (canvas.parentElement !== el) {
        delete canvas.dataset.shown; // The picture shows until this scene has been drawn.
        el.prepend(canvas);
      }
      seen.push({ id, ...stage, hover: hooks.hover.current });
    }
    if (seen.length || this.busy) this.send({ type: "frame", ...this.pointer, seen });
    this.busy = seen.length > 0;
  };

  add(el: HTMLElement, project: Project, index: number, hooks: Hooks) {
    const id = project.slug;
    this.entries.set(id, { el, hooks, surface: index % 2, ready: false });
    this.watch.observe(el);
    this.measure();
    this.send({ type: "add", id, live: project.live!, tone: project.tone, surface: index % 2 });
    return {
      press: () => this.send({ type: "press", id }),
      stop: () => {
        this.watch.unobserve(el);
        this.entries.delete(id);
      },
    };
  }

  private fail() {
    const hooks = [...this.entries.values()].map((e) => e.hooks);
    this.stop();
    hooks.forEach((h) => h.onFail());
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.watch.disconnect();
    removeEventListener("pointermove", this.move);
    this.worker.terminate(); // Frees everything it holds.
    this.canvases.forEach((c) => c.remove());
  }
}

let engine: Engine | null = null;
let users = 0;

/** Adds a live scene inside el. The engine starts with the first and stops with the last. */
export function mount(el: HTMLElement, project: Project, index: number, hooks: Hooks) {
  engine ??= new Engine();
  const own = engine;
  if (own.stopped) throw new Error("The 3D scenes have stopped");
  users++;
  const scene = own.add(el, project, index, hooks);
  let stopped = false;
  return {
    press: scene.press,
    stop: () => {
      if (stopped) return;
      stopped = true;
      scene.stop();
      if (--users === 0) {
        own.stop();
        engine = null;
      }
    },
  };
}
