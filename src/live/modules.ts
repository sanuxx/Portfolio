import * as THREE from "three";
import { box, contact, follow, glass, mat, mesh, metals, type Model, part, picture, random } from "./kit";

function wood(light: string, dark: string, seed: number) {
  const rnd = random(seed);
  return picture(1024, 1024, (c, w, h) => {
    c.fillStyle = light;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = dark;
    for (let i = 0; i < 420; i++) {
      const y = rnd() * h, amp = 4 + rnd() * 16, phase = rnd() * 6;
      c.beginPath();
      for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x / 210 + phase) * amp + Math.sin(x / 61 + phase * 3) * 1.6);
      c.globalAlpha = 0.05 + rnd() * 0.22;
      c.lineWidth = 0.6 + rnd() * 3;
      c.stroke();
    }
    c.globalAlpha = 1;
  });
}

const icon = (name: string, ink: string) => picture(256, 256, (c) => {
  c.strokeStyle = c.fillStyle = ink;
  c.lineWidth = 15;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  if (name === "play") { c.moveTo(98, 78); c.lineTo(178, 128); c.lineTo(98, 178); c.closePath(); c.fill(); }
  if (name === "book") { c.moveTo(128, 92); c.quadraticCurveTo(92, 68, 56, 80); c.lineTo(56, 172); c.quadraticCurveTo(92, 160, 128, 184); c.quadraticCurveTo(164, 160, 200, 172); c.lineTo(200, 80); c.quadraticCurveTo(164, 68, 128, 92); c.lineTo(128, 184); c.stroke(); }
  if (name === "tick") { c.moveTo(74, 130); c.lineTo(112, 168); c.lineTo(184, 90); c.stroke(); }
  if (name === "chart") { [[76, 150], [128, 108], [180, 74]].forEach(([x, y]) => { c.moveTo(x, 182); c.lineTo(x, y); }); c.stroke(); }
  if (name === "people") { c.arc(128, 96, 27, 0, 7); c.fill(); c.beginPath(); c.arc(128, 192, 52, Math.PI, 0); c.fill(); }
  if (name === "chat") { c.roundRect(62, 72, 132, 92, 22); c.moveTo(96, 164); c.lineTo(92, 194); c.lineTo(128, 164); c.stroke(); }
});

type Cell = [col: number, row: number];
/** Size, skin and icon, then its place in the first and the second arrangement. */
const tiles: [w: number, d: number, skin: string, name: string, a: Cell, b: Cell][] = [
  [2, 1, "ink", "book", [0, 0], [1, 0]], [1, 1, "white", "tick", [2, 0], [3, 0]], [1, 2, "lavender", "chart", [3, 0], [0, 0]],
  [1, 2, "white", "people", [0, 1], [0, 2]], [1, 1, "metal", "", [1, 1], [1, 2]], [1, 1, "walnut", "chat", [2, 1], [3, 1]],
  [2, 1, "white", "play", [1, 2], [1, 1]], [1, 1, "glass", "", [3, 2], [2, 2]], [1, 1, "walnut", "tick", [0, 3], [0, 4]],
  [1, 2, "ink", "chart", [1, 3], [3, 2]], [1, 2, "white", "book", [3, 3], [1, 3]], [1, 1, "glass", "", [0, 4], [3, 4]], [1, 1, "metal", "", [2, 4], [2, 4]],
];
const U = 1.02, H = 0.78, STEP = 1.06, FLOOR = 0.17 + H / 2;

/** A tray of learning modules: same tray, any arrangement. One is still being placed. */
export function modules(scene: THREE.Scene): Model {
  scene.add(contact(4.56, 5.68, "#2b2350"));
  const oak = mat("#ffffff", { map: wood("#c99a63", "#6d4218", 5), roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const W = 4.56, D = 5.68;
  scene.add(box(W, 0.16, D, 0.05, oak, [0, 0.08, 0]));
  for (const x of [-1, 1]) scene.add(box(0.2, 0.72, D, 0.06, oak, [x * (W / 2 - 0.1), 0.36, 0]));
  for (const z of [-1, 1]) scene.add(box(W, 0.72, 0.2, 0.06, oak, [0, 0.36, z * (D / 2 - 0.1)]));
  const skins: Record<string, THREE.Material> = {
    white: mat("#f5f3ee", { roughness: 0.42 }),
    lavender: mat("#a98ff0", { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    ink: mat("#202024", { roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
    walnut: mat("#ffffff", { map: wood("#7a4f31", "#2c1608", 9), roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    metal: metals.aluminium(),
    glass: glass("#6a3fe0", 0.62),
  };
  const block = (w: number, d: number, skin: string, name: string) => {
    const g = new THREE.Group();
    g.add(box(w * U + (w - 1) * 0.04, H, d * U + (d - 1) * 0.04, 0.11, skins[skin]));
    if (name) {
      const m = mesh(new THREE.PlaneGeometry(0.86, 0.86), mat("#fff", { map: icon(name, ["ink", "walnut"].includes(skin) ? "#faf9f7" : "#1b1b1e"), transparent: true, roughness: 0.5 }), [0, H / 2 + 0.004, 0], [-Math.PI / 2, 0, 0]);
      m.castShadow = false;
      g.add(m);
    }
    scene.add(g);
    return g;
  };
  const place = ([col, row]: Cell, w: number, d: number) => new THREE.Vector3((col + w / 2 - 2) * STEP, FLOOR, (row + d / 2 - 2.5) * STEP);
  const pieces = tiles.map(([w, d, skin, name, a, b]) => ({ g: block(w, d, skin, name), spots: [place(a, w, d), place(b, w, d)] }));
  // The gap is at column 2, row 3. This one is tipping into it.
  const last = block(1, 1, "lavender", "people");
  const tipped = { at: new THREE.Vector3(0.5 * STEP + 0.12, 1.18, STEP - 0.02), turn: [0.12, 0.16, 0.5] };
  const home = place([2, 3], 1, 1);

  let from = 0, to = 0, placed = 0, still = false;
  const lay = (since: number) => pieces.forEach(({ g, spots }, i) => {
    const k = from === to ? 1 : part(since, 0.55 + i * 0.09, 1.45 + i * 0.09);
    g.position.lerpVectors(spots[from], spots[to], k);
    // Each one crosses at its own height, so they never touch.
    if (!spots[0].equals(spots[1])) g.position.y += Math.sin(k * Math.PI) * (0.95 + (i % 5) * 0.42);
    g.rotation.z = Math.sin(k * Math.PI) * (i % 2 ? 0.16 : -0.16);
  });
  lay(9);
  return {
    view: { from: [4.3, 9.6, 8.6], at: [0, 0.2, 0.15], fov: 32 },
    pivot: [0.65, 1.18, 1.04],
    press: { at: [0.65, 1.1, 1.04], r: 0.95 },
    note: [0.2, 1.2, -3.3],
    runs: 2.75,
    begin() {
      from = to;
      to = 1 - to;
      still = false;
    },
    reset() {
      from = to = 0;
      placed = 0;
      still = false;
      lay(9);
    },
    update({ time, delta, mood, since, hover }) {
      const active = mood !== "waiting";
      placed = follow(placed, active ? part(since, 0, 0.35) : 0, 18, delta);
      const loose = 1 - placed;
      last.position.lerpVectors(home, tipped.at, loose);
      last.position.y += (Math.sin(time * 1.8) * 0.03 + hover * 0.08) * loose;
      last.rotation.set(tipped.turn[0] * loose, tipped.turn[1] * loose, (tipped.turn[2] + Math.sin(time * 1.3) * 0.05) * loose);
      if (mood === "done") {
        if (still) return false;
        still = true;
      }
      if (active) lay(mood === "done" ? 9 : since);
      return true;
    },
  };
}
