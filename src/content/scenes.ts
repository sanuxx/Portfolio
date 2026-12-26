import { asset } from "@/lib/hosting";
import type { Focus } from "../lib/camera";
import type { LiveName } from "../live/words";

type Door = [x: number, y: number, radius: number];

export type Scene = {
  /** Shown in the admin screen */
  label: string;
  /** A 3D illustration, made with tools/illustrations. Not a product screenshot.
   *  A widescreen version sits next to it, with "-wide" in its name. */
  image: string;
  imageAlt: string;
  /** Background colour behind the picture. */
  tone: "lime" | "lavender" | "peach";
  /** The spot in the picture that opens into the next scene: x, y and radius,
   *  as fractions of the picture (radius is a fraction of its width). */
  door: { wide: Door; tall: Door; square?: boolean };
  /** Centre of the subject in the widescreen picture, used to frame it on phones. */
  centre: [x: number, y: number];
  /** Drawn live in the Work section, with src/live. The picture is the fallback. */
  live?: LiveName;
  /** Where the camera goes for each step of the project page. */
  focus: Focus[];
};

export const scenes = {
  agents: {
    label: "Control box and cables",
    image: asset("/work/agents.webp"),
    imageAlt: "A metal control box with cables running in, a large green approval button and a single cable running out",
    tone: "lime",
    live: "agents",
    door: {
      wide: [0.74, 0.385, 0.066],
      tall: [0.61, 0.385, 0.15]
    },
    centre: [0.64, 0.42],
    focus: [
      [0.42, 0.27, 0.46],
      [0.59, 0.38, 0.38],
      [0.74, 0.385, 0.33],
      [0.89, 0.62, 0.44]
    ]
  },
  support: {
    label: "Glass bubble and documents",
    image: asset("/work/support.webp"),
    imageAlt: "A glass speech bubble standing on a stack of documents and books",
    tone: "lavender",
    live: "support",
    door: {
      wide: [0.684, 0.35, 0.08],
      tall: [0.485, 0.35, 0.17],
      square: true
    },
    centre: [0.68, 0.5],
    focus: [
      [0.684, 0.33, 0.36],
      [0.7, 0.56, 0.33],
      [0.68, 0.5, 0.62]
    ]
  },
  code: {
    label: "Laptop and padlock",
    image: asset("/work/code.webp"),
    imageAlt: "A laptop showing code, with a brass padlock in front of it",
    tone: "peach",
    live: "code",
    door: {
      wide: [0.816, 0.7, 0.017],
      tall: [0.785, 0.7, 0.034]
    },
    centre: [0.67, 0.48],
    focus: [
      [0.63, 0.36, 0.36],
      [0.64, 0.52, 0.48],
      [0.816, 0.65, 0.27]
    ]
  },
  modules: {
    label: "Tray of tiles",
    image: asset("/work/modules.webp"),
    imageAlt: "A wooden tray of learning tiles in different materials, with one tile being placed",
    tone: "lavender",
    live: "modules",
    door: {
      wide: [0.703, 0.505, 0.05],
      tall: [0.53, 0.507, 0.11],
      square: true
    },
    centre: [0.675, 0.52],
    focus: [
      [0.67, 0.6, 0.58],
      [0.703, 0.5, 0.3],
      [0.76, 0.3, 0.4]
    ]
  },
  wheel: {
    label: "Wheel and brake",
    image: asset("/work/wheel.webp"),
    imageAlt: "A car wheel, drilled brake disc and hub separated along their axle",
    tone: "peach",
    live: "wheel",
    door: {
      wide: [0.561, 0.487, 0.02],
      tall: [0.215, 0.487, 0.04]
    },
    centre: [0.69, 0.47],
    focus: [
      [0.585, 0.49, 0.44],
      [0.775, 0.44, 0.27],
      [0.69, 0.47, 0.6]
    ]
  },
  order: {
    label: "Cables through a comb",
    image: asset("/work/order.webp"),
    imageAlt: "Tangled cables passing through a metal comb and coming out in straight lines",
    tone: "lime",
    live: "order",
    door: {
      wide: [0.675, 0.52, 0.02],
      tall: [0.478, 0.48, 0.04]
    },
    centre: [0.69, 0.5],
    focus: [
      [0.74, 0.25, 0.42],
      [0.675, 0.5, 0.34],
      [0.6, 0.78, 0.45]
    ]
  },
  contacts: {
    label: "Rotary card file",
    image: asset("/work/contacts.webp"),
    imageAlt: "A rotary card file with orange wheels, turned to one person's card",
    tone: "peach",
    door: {
      wide: [0.634, 0.303, 0.022],
      tall: [0.376, 0.303, 0.049],
      square: true
    },
    centre: [0.69, 0.52],
    focus: [
      [0.69, 0.55, 0.5],
      [0.7, 0.31, 0.32],
      [0.73, 0.24, 0.36]
    ]
  },
  tasks: {
    label: "Checklist",
    image: asset("/work/tasks.webp"),
    imageAlt: "A large standing checklist with three boxes ticked and a green tick on its way to the last one",
    tone: "lavender",
    door: {
      wide: [0.588, 0.355, 0.024],
      tall: [0.274, 0.355, 0.053],
      square: true
    },
    centre: [0.69, 0.5],
    focus: [
      [0.7, 0.32, 0.42],
      [0.6, 0.6, 0.32],
      [0.69, 0.5, 0.62]
    ]
  },
  flow: {
    label: "Conveyor with three gates",
    image: asset("/work/flow.webp"),
    imageAlt: "Parcels on a small conveyor belt passing through three arches, gaining a mark at each one",
    tone: "lime",
    door: {
      wide: [0.822, 0.358, 0.011],
      tall: [0.728, 0.392, 0.02]
    },
    centre: [0.69, 0.53],
    focus: [
      [0.58, 0.46, 0.36],
      [0.71, 0.48, 0.36],
      [0.8, 0.5, 0.38]
    ]
  }
} satisfies Record<string, Scene> as Record<string, Scene>;

export const sceneOptions = Object.entries(scenes).map(([value, { label }]) => ({ value, label }));
