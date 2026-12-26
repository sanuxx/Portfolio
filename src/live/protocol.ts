import type { LiveName, Mood } from "./words";

/** What the page tells the 3D worker. Scenes are named by their project's address. */
export type ToWorker =
  | { type: "start"; canvases: OffscreenCanvas[] }
  | { type: "add"; id: string; live: LiveName; tone: "lime" | "lavender" | "peach"; surface: number }
  | { type: "size"; width: number; height: number; tall: boolean; density: number }
  /** Sent on every frame that shows a live scene, and once more when none does. */
  | { type: "frame"; x: number; y: number; seen: { id: string; open: number; next: number; free: number; hover: boolean }[] }
  | { type: "press"; id: string };

export type Spots = Record<"x" | "y" | "r" | "nx" | "ny", number>;

/** What the 3D worker answers. */
export type FromWorker =
  | { type: "ready"; id: string }
  | { type: "failed"; id?: string }
  | { type: "mood"; id: string; mood: Mood }
  /** The scene now fills its surface, so the surface can be shown. */
  | { type: "drawn"; id: string }
  /** Where the button and the label belong on screen */
  | { type: "spots"; id: string; spots: Spots };
