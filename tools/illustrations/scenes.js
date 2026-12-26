import * as THREE from "three";
import { V, backdrop, box, cable, canvasTexture, cyl, lathe, mat, mesh, metals, random, rubber, wood } from "./kit.js";

const LIME = "#c9e64a", LAVENDER = "#a98ff0", APRICOT = "#f58a4b";
const extrude = (shape, depth, bevel = 0.04) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 40 });

/** An approval desk: many lines come in, nothing goes out until someone presses the button. */
function agents(s) {
  s.add(backdrop("#dbe3b4", 30));
  s.add(box(4.6, 1, 3.2, 0.16, metals.aluminium(), [0, 0.62, 0]));
  s.add(box(4.3, 0.06, 2.9, 0.03, mat("#1c1d1f", { roughness: 0.55, metalness: 0.4 }), [0, 1.13, 0]));
  for (const x of [-1.8, 1.8]) for (const z of [-1.1, 1.1]) s.add(cyl(0.2, 0.2, 0.14, rubber(), [x, 0.07, z]));
  for (const x of [-2, 2]) for (const z of [-1.3, 1.3]) s.add(cyl(0.07, 0.07, 0.05, metals.steel(), [x, 1.165, z]));
  // Button
  const bx = 0.75;
  s.add(lathe([[0.98, 0], [1.2, 0], [1.2, 0.12], [1.14, 0.2], [1.02, 0.2], [0.98, 0.14], [0.98, 0]], metals.chrome(), [bx, 1.16, 0]));
  const cap = [[0, 0.46]];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; cap.push([0.8 + Math.sin(a) * 0.14, 0.32 + Math.cos(a) * 0.14]); }
  cap.push([0.94, 0]);
  cap.reverse(); // bottom to top, so the surface faces outwards
  s.add(lathe(cap, mat(LIME, { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 }), [bx, 1.16, 0]));
  const tick = new THREE.Shape();
  [[-0.42, 0.02], [-0.3, 0.14], [-0.1, -0.06], [0.32, 0.36], [0.44, 0.24], [-0.1, -0.3]].forEach(([x, y], i) => (i ? tick.lineTo(x, y) : tick.moveTo(x, y)));
  s.add(mesh(extrude(tick, 0.03, 0.012), mat("#141414", { roughness: 0.4 }), [bx, 1.615, 0], [-Math.PI / 2, 0, 0.3]));
  // Status lamps and switches, one per incoming line
  for (let i = 0; i < 5; i++) {
    const z = -1 + i * 0.5;
    s.add(cyl(0.1, 0.1, 0.05, metals.chrome(), [-1.75, 1.18, z]));
    const lit = i === 2;
    s.add(mesh(new THREE.SphereGeometry(0.075, 32, 16), mat(lit ? LIME : "#5b5f4b", { roughness: 0.15, emissive: lit ? "#c8ff2a" : "#000", emissiveIntensity: 5 }), [-1.75, 1.2, z]));
    s.add(cyl(0.12, 0.13, 0.06, metals.steel(), [-1.15, 1.19, z]));
    s.add(cyl(0.05, 0.035, 0.34, metals.chrome(), [-1.15 + (lit ? 0.07 : -0.07), 1.34, z], [0, 0, lit ? -0.42 : 0.42]));
  }
  // Lines in from the left, one line out to the right
  const colours = ["#1b1c1e", "#f2f0ea", "#1b1c1e", "#8d9099", "#f2f0ea"];
  for (let i = 0; i < 5; i++) {
    const z = -1 + i * 0.5;
    s.add(cyl(0.15, 0.15, 0.3, metals.dark(), [-2.42, 0.66, z], [0, 0, Math.PI / 2]));
    s.add(cable([V(-2.45, 0.66, z), V(-2.9, 0.62, z), V(-3.5, 0.13, z - 0.1), V(-4.2 - i * 0.42, 0.11, z - 0.9), V(-4.7 - i * 0.5, 0.11, -4.5 + (i % 2) * 0.4), V(-4.4 - i * 0.55, 0.11, -9), V(-5 - i * 0.6, 0.11, -20)], 0.1, rubber(colours[i])));
  }
  s.add(cyl(0.24, 0.24, 0.34, metals.dark(), [2.42, 0.66, 0.5], [0, 0, Math.PI / 2]));
  s.add(cable([V(2.45, 0.66, 0.5), V(2.95, 0.62, 0.5), V(3.5, 0.19, 0.8), V(3.9, 0.17, 2.2), V(3.2, 0.17, 4.2), V(2.2, 0.17, 8)], 0.17, mat(LIME, { roughness: 0.5 })));
  return { from: [3.2, 8.6, 11.4], at: [0.1, 0.35, 0.3], fov: 33 };
}

/** A pile of documents with one clear answer standing on it. */
function support(s) {
  s.add(backdrop("#d6d0ea"));
  const rnd = random(11);
  let y = 0;
  const books = [["#2a2440", 3.5, 4.5, 0.5, 0.06], [LAVENDER, 3.3, 4.3, 0.42, -0.1]];
  for (const [color, w, d, h, turn] of books) {
    const g = new THREE.Group();
    g.add(box(w, 0.06, d, 0.025, mat(color, { roughness: 0.6 }), [0, 0.03, 0]));
    g.add(box(w, 0.06, d, 0.025, mat(color, { roughness: 0.6 }), [0, h - 0.03, 0]));
    g.add(box(0.08, h, d, 0.035, mat(color, { roughness: 0.6 }), [-w / 2 + 0.03, h / 2, 0]));
    for (let i = 0; i < 9; i++) g.add(box(w - 0.18, (h - 0.12) / 9 - 0.003, d - 0.16, 0.004, mat("#f1ece0", { roughness: 0.9 }), [-0.02 + rnd() * 0.012, 0.06 + ((i + 0.5) * (h - 0.12)) / 9, rnd() * 0.012]));
    g.position.set(0, y, 0);
    g.rotation.y = turn;
    s.add(g);
    y += h;
  }
  const page = canvasTexture(1024, 1448, (c, w, h) => {
    c.fillStyle = "#fbfaf6";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#26252b";
    c.fillRect(110, 120, 520, 44);
    for (let i = 0; i < 30; i++) {
      if (i % 8 === 7) continue;
      c.fillStyle = i === 12 || i === 13 ? "#cbb9ff" : "#fbfaf6";
      c.fillRect(100, 232 + i * 37, 824, 34);
      let x = 110;
      const end = i % 8 === 6 ? 520 : 900;
      c.fillStyle = "#55535c";
      while (x < end) { const l = 24 + rnd() * 76; c.fillRect(x, 242 + i * 37, Math.min(l, end - x), 11); x += l + 13; }
    }
  });
  for (let i = 0; i < 26; i++) {
    const top = i === 25;
    const m = box(2.9, 0.018, 4.1, 0.004, mat("#f8f6f0", { roughness: 0.85 }), [(rnd() - 0.5) * 0.12, y + 0.01, (rnd() - 0.5) * 0.12], [0, 0.05 + (rnd() - 0.5) * 0.13, 0]);
    s.add(m);
    if (top) {
      const print = mesh(new THREE.PlaneGeometry(2.88, 4.08), mat("#fff", { map: page, roughness: 0.85 }), [m.position.x, y + 0.021, m.position.z]);
      print.rotation.set(-Math.PI / 2, 0, m.rotation.y);
      s.add(print);
    }
    y += 0.02;
  }
  // Glass speech bubble
  const b = new THREE.Shape();
  const w = 1.25, h = 0.82, r = 0.34;
  b.moveTo(-w + r, -h);
  b.lineTo(-0.62, -h); b.lineTo(-0.78, -h - 0.46); b.lineTo(-0.12, -h);
  b.lineTo(w - r, -h); b.quadraticCurveTo(w, -h, w, -h + r);
  b.lineTo(w, h - r); b.quadraticCurveTo(w, h, w - r, h);
  b.lineTo(-w + r, h); b.quadraticCurveTo(-w, h, -w, h - r);
  b.lineTo(-w, -h + r); b.quadraticCurveTo(-w, -h, -w + r, -h);
  const bubble = new THREE.Group();
  bubble.add(mesh(extrude(b, 0.42, 0.08), mat("#ffffff", { roughness: 0.02, transmission: 1, ior: 1.48, thickness: 1, attenuationColor: new THREE.Color("#b79cff"), attenuationDistance: 1.5 }), [0, 0, -0.21]));
  for (let i = -1; i <= 1; i++) bubble.add(mesh(new THREE.SphereGeometry(0.17, 48, 32), mat(i ? "#ffffff" : "#6b46e0", { roughness: 0.25 }), [i * 0.58, 0, 0]));
  bubble.position.set(0.1, y + h + 0.54, 0.35);
  bubble.rotation.y = 0.22;
  s.add(bubble);
  return { from: [3.5, 6.4, 10], at: [0.05, 1.6, 0], fov: 34 };
}

/** A laptop full of code, with a real lock in front of it. */
function code(s) {
  s.add(backdrop("#eed2bd"));
  const body = () => mat("#8b8e94", { metalness: 1, roughness: 0.34 });
  s.add(box(4.6, 0.16, 3.1, 0.07, body(), [0, 0.1, 0]));
  s.add(box(4.05, 0.02, 1.5, 0.01, mat("#141517", { roughness: 0.7 }), [0, 0.176, -0.45]));
  const key = mat("#1e1f22", { roughness: 0.55 });
  for (let row = 0; row < 5; row++) {
    const z = -1.03 + row * 0.29;
    if (row === 4) {
      [[-1.8, 0.24], [-1.52, 0.24], [-1.24, 0.24], [-0.94, 0.3], [0.02, 1.52], [0.98, 0.3], [1.27, 0.24], [1.55, 0.24], [1.82, 0.24]].forEach(([x, w]) => s.add(box(w, 0.05, 0.24, 0.02, key, [x, 0.2, z])));
    } else for (let i = 0; i < 14; i++) s.add(box(0.25, 0.05, 0.24, 0.02, key, [-1.85 + i * 0.2846, 0.2, z]));
  }
  s.add(box(1.5, 0.012, 0.92, 0.006, mat("#7d8086", { metalness: 1, roughness: 0.42 }), [0, 0.181, 0.92]));
  const screen = canvasTexture(1600, 1000, (c, w, h) => {
    c.fillStyle = "#15161a";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#1d1f25";
    c.fillRect(0, 0, 300, h);
    c.fillRect(0, 0, w, 54);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.arc(32 + i * 30, 27, 9, 0, 7); c.fill(); });
    c.font = "600 25px Consolas, monospace";
    const files = ["src", "  auth", "    session.ts", "    tokens.ts", "  api", "    routes.ts", "    guard.ts", "  lib", "    crypto.ts", "tests", "package.json"];
    files.forEach((f, i) => { c.fillStyle = i === 6 ? "#ffb285" : "#8b8f9a"; c.fillText(f, 26, 108 + i * 42); });
    const tone = { k: "#ff9d6b", f: "#8ec5ff", s: "#a8dc7a", t: "#d9dbe2", c: "#6d727e" };
    const lines = [
      [["c", "// Check every request before it reaches the data"]],
      [["k", "export async function "], ["f", "guard"], ["t", "(request: Request) {"]],
      [["k", "  const "], ["t", "token = "], ["f", "readToken"], ["t", "(request.headers);"]],
      [["k", "  if "], ["t", "(!token) "], ["k", "return "], ["f", "deny"], ["t", "("], ["s", '"missing token"'], ["t", ");"]],
      [],
      [["k", "  const "], ["t", "session = "], ["k", "await "], ["f", "verify"], ["t", "(token);"]],
      [["k", "  if "], ["t", "(session.expired) "], ["k", "return "], ["f", "deny"], ["t", "("], ["s", '"expired"'], ["t", ");"]],
      [],
      [["c", "  // Least privilege: only what this route needs"]],
      [["k", "  const "], ["t", "allowed = session.scopes."], ["f", "includes"], ["t", "(request.scope);"]],
      [["k", "  return "], ["t", "allowed ? "], ["f", "next"], ["t", "(request) : "], ["f", "deny"], ["t", "("], ["s", '"scope"'], ["t", ");"]],
      [["t", "}"]],
      [],
      [["k", "function "], ["f", "deny"], ["t", "(reason: "], ["f", "string"], ["t", ") {"]],
      [["k", "  return new "], ["f", "Response"], ["t", "(reason, { status: "], ["s", "401"], ["t", " });"]],
      [["t", "}"]],
    ];
    c.fillStyle = "#2b2430";
    c.fillRect(300, 80 + 9 * 54, w - 300, 50);
    lines.forEach((l, i) => {
      const y = 116 + i * 54;
      c.fillStyle = "#4c505a";
      c.fillText(String(i + 1).padStart(2), 322, y);
      let x = 384;
      l.forEach(([k, str]) => { c.fillStyle = tone[k]; c.fillText(str, x, y); x += c.measureText(str).width; });
    });
  });
  const lid = new THREE.Group();
  lid.add(box(4.6, 3, 0.1, 0.045, body(), [0, 1.5, 0]));
  lid.add(box(4.5, 2.9, 0.02, 0.01, mat("#08080a", { roughness: 0.2 }), [0, 1.5, 0.046]));
  lid.add(mesh(new THREE.PlaneGeometry(4.3, 2.69), mat("#000", { roughness: 0.25, emissive: "#ffffff", emissiveMap: screen, emissiveIntensity: 1.15 }), [0, 1.52, 0.0575]));
  lid.position.set(0, 0.17, -1.52);
  lid.rotation.x = -0.3;
  s.add(lid);
  s.add(cyl(0.075, 0.075, 3.6, metals.dark(), [0, 0.17, -1.52], [0, 0, Math.PI / 2]));
  // Padlock
  const lock = new THREE.Group();
  lock.add(box(1.3, 1.08, 0.52, 0.13, metals.brass(), [0, 0.54, 0]));
  lock.add(box(1.31, 0.09, 0.53, 0.04, mat("#b98d3a", { metalness: 1, roughness: 0.4 }), [0, 0.88, 0]));
  const u = [V(-0.38, 0.95, 0), V(-0.38, 1.35, 0)];
  for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; u.push(V(Math.cos(a) * 0.38, 1.42 + Math.sin(a) * 0.4, 0)); }
  u.push(V(0.38, 1.35, 0), V(0.38, 0.95, 0));
  lock.add(cable(u, 0.105, metals.chrome(), 160));
  for (const x of [-0.38, 0.38]) lock.add(cyl(0.15, 0.15, 0.05, metals.steel(), [x, 1.09, 0]));
  lock.add(cyl(0.21, 0.21, 0.03, metals.steel(), [0, 0.46, 0.265], [Math.PI / 2, 0, 0]));
  lock.add(cyl(0.065, 0.065, 0.02, mat("#050505"), [0, 0.5, 0.281], [Math.PI / 2, 0, 0]));
  lock.add(box(0.055, 0.17, 0.02, 0.008, mat("#050505"), [0, 0.41, 0.281]));
  lock.position.set(1.15, 0, 2.55);
  lock.rotation.y = -0.38;
  s.add(lock);
  return { from: [-3.3, 5.4, 12.2], at: [0.15, 1.2, 0.3], fov: 34 };
}

const icon = (name, ink) => canvasTexture(256, 256, (c) => {
  c.clearRect(0, 0, 256, 256);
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

/** A tray of learning modules: same tray, any arrangement. One is still being placed. */
function modules(s) {
  s.add(backdrop("#d6d0ea"));
  const oak = wood("#c99a63", "#6d4218", 5);
  const walnut = wood("#7a4f31", "#2c1608", 9);
  const tray = () => mat("#ffffff", { map: oak, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const W = 4.56, D = 5.68;
  s.add(box(W, 0.16, D, 0.05, tray(), [0, 0.08, 0]));
  for (const x of [-1, 1]) s.add(box(0.2, 0.72, D, 0.06, tray(), [x * (W / 2 - 0.1), 0.36, 0]));
  for (const z of [-1, 1]) s.add(box(W, 0.72, 0.2, 0.06, tray(), [0, 0.36, z * (D / 2 - 0.1)]));
  const skins = {
    white: () => mat("#f5f3ee", { roughness: 0.42 }),
    lavender: () => mat(LAVENDER, { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    ink: () => mat("#202024", { roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
    walnut: () => mat("#ffffff", { map: walnut, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    metal: () => metals.aluminium(),
    glass: () => mat("#ffffff", { roughness: 0.05, transmission: 1, ior: 1.46, thickness: 1, attenuationColor: new THREE.Color("#a98ff0"), attenuationDistance: 1.1 }),
  };
  const U = 1.02, H = 0.78;
  const block = (w, d, skin, name) => {
    const g = new THREE.Group();
    g.add(box(w * U + (w - 1) * 0.04, H, d * U + (d - 1) * 0.04, 0.11, skins[skin]()));
    if (name) g.add(mesh(new THREE.PlaneGeometry(0.86, 0.86), mat("#fff", { map: icon(name, ["ink", "walnut"].includes(skin) ? "#faf9f7" : "#1b1b1e"), transparent: true, roughness: 0.5 }), [0, H / 2 + 0.004, 0], [-Math.PI / 2, 0, 0]));
    return g;
  };
  const step = 1.06;
  const put = (col, row, w, d, skin, name) => {
    const g = block(w, d, skin, name);
    g.position.set((col + w / 2 - 2) * step, 0.17 + H / 2, (row + d / 2 - 2.5) * step);
    s.add(g);
  };
  put(0, 0, 2, 1, "ink", "book"); put(2, 0, 1, 1, "white", "tick"); put(3, 0, 1, 2, "lavender", "chart");
  put(0, 1, 1, 2, "white", "people"); put(1, 1, 1, 1, "metal"); put(2, 1, 1, 1, "walnut", "chat");
  put(1, 2, 2, 1, "white", "play"); put(3, 2, 1, 1, "glass");
  put(0, 3, 1, 1, "walnut", "tick"); put(1, 3, 1, 2, "ink", "chart"); put(3, 3, 1, 2, "white", "book");
  put(0, 4, 1, 1, "glass"); put(2, 4, 1, 1, "metal");
  // The gap is at column 2, row 3. This one is tipping into it.
  const last = block(1, 1, "lavender", "people");
  last.position.set(0.5 * step + 0.12, 1.18, 1 * step - 0.02);
  last.rotation.set(0.12, 0.16, 0.5);
  s.add(last);
  return { from: [4.3, 9.6, 8.6], at: [0, 0.2, 0.15], fov: 32 };
}

/** A wheel taken apart along its axle, the way a workshop manual shows it. */
function wheel(s) {
  s.add(backdrop("#eed2bd", 9));
  const g = new THREE.Group();
  const axis = [Math.PI / 2, 0, 0]; // lathe axis (y) becomes z, towards the viewer
  // Tyre
  const tyre = new THREE.Group();
  const black = mat("#1a1a1b", { roughness: 0.74 });
  tyre.add(lathe([
    [1.52, -0.56], [1.6, -0.63], [1.8, -0.7], [2.02, -0.7], [2.2, -0.63], [2.28, -0.54], [2.31, -0.44],
    [2.31, -0.3], [2.25, -0.29], [2.25, -0.22], [2.32, -0.21], [2.32, -0.04], [2.26, -0.035], [2.26, 0.035], [2.32, 0.04], [2.32, 0.21],
    [2.25, 0.22], [2.25, 0.29], [2.31, 0.3], [2.31, 0.44], [2.28, 0.54], [2.2, 0.63], [2.02, 0.7], [1.8, 0.7], [1.6, 0.63], [1.52, 0.56],
    [1.5, 0.4], [1.5, -0.4], [1.52, -0.56],
  ], black, [0, 0, 0], axis));
  for (let i = 0; i < 76; i++) {
    const a = (i / 76) * Math.PI * 2;
    for (const [z, turn] of [[-0.44, 0.35], [0.44, -0.35], [-0.125, 0.5], [0.125, -0.5]]) {
      const b = box(0.13, 0.05, Math.abs(z) > 0.3 ? 0.27 : 0.15, 0.012, black, [Math.cos(a) * 2.325, Math.sin(a) * 2.325, z]);
      b.rotation.set(0, 0, a - Math.PI / 2);
      b.rotateY(turn);
      tyre.add(b);
    }
  }
  for (const r of [1.72, 2.1]) tyre.add(mesh(new THREE.TorusGeometry(r, 0.012, 8, 160), black, [0, 0, 0.705]));
  // Alloy rim
  const alloy = () => mat("#d5d7da", { metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.05 });
  const rim = new THREE.Group();
  rim.add(lathe([[1.44, -0.54], [1.54, -0.56], [1.55, -0.5], [1.4, -0.42], [1.34, 0], [1.4, 0.4], [1.55, 0.5], [1.55, 0.57], [1.49, 0.6], [1.42, 0.52], [1.36, 0.42], [1.29, 0], [1.35, -0.42], [1.44, -0.54]], alloy(), [0, 0, 0], axis));
  for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
    const spoke = new THREE.Shape();
    spoke.moveTo(0.22, side * 0.05); spoke.lineTo(1.42, side * 0.2); spoke.lineTo(1.42, side * 0.36); spoke.lineTo(0.3, side * 0.24); spoke.closePath();
    const m = mesh(extrude(spoke, 0.12, 0.035), alloy(), [0, 0, 0.3]);
    m.rotation.z = (i / 5) * Math.PI * 2 + Math.PI / 2;
    rim.add(m);
  }
  rim.add(cyl(0.38, 0.42, 0.24, alloy(), [0, 0, 0.36], axis));
  rim.add(cyl(0.19, 0.19, 0.06, mat(APRICOT, { roughness: 0.3, clearcoat: 1 }), [0, 0, 0.5], axis));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; rim.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 6), metals.dark(), [Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0.5], axis)); }
  const front = new THREE.Group();
  front.add(tyre, rim);
  front.position.z = 1.9;
  // Drilled brake disc and caliper
  const ring = new THREE.Shape().absarc(0, 0, 1.2, 0, Math.PI * 2);
  ring.holes.push(new THREE.Path().absarc(0, 0, 0.58, 0, Math.PI * 2, true));
  for (let i = 0; i < 16; i++) for (let k = 0; k < 3; k++) {
    const a = (i / 16) * Math.PI * 2 + k * 0.13;
    const r = 0.74 + k * 0.17;
    ring.holes.push(new THREE.Path().absarc(Math.cos(a) * r, Math.sin(a) * r, 0.035, 0, Math.PI * 2, true));
  }
  const disc = new THREE.Group();
  for (const z of [-0.12, 0.04]) disc.add(mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.06, bevelEnabled: false, curveSegments: 72 }), metals.steel(), [0, 0, z]));
  disc.add(lathe([[0.62, 0], [0.62, 0.1], [0.5, 0.14], [0.48, 0.34], [0.2, 0.34], [0.2, 0.28]], metals.dark(), [0, 0, 0], axis));
  const arc = new THREE.Shape();
  arc.absarc(0, 0, 1.36, -0.42, 0.42, false);
  arc.absarc(0, 0, 0.8, 0.36, -0.36, true);
  arc.closePath();
  disc.add(mesh(extrude(arc, 0.42, 0.05), mat(APRICOT, { roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }), [0, 0, -0.2], [0, 0, 0.5]));
  disc.position.z = -1.1;
  // Hub, studs and axle
  const hub = new THREE.Group();
  hub.add(cyl(0.62, 0.62, 0.14, metals.steel(), [0, 0, 0], axis));
  hub.add(cyl(0.34, 0.36, 0.5, metals.dark(), [0, 0, -0.3], axis));
  hub.add(cyl(0.2, 0.2, 0.24, metals.chrome(), [0, 0, 0.16], axis));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; hub.add(cyl(0.05, 0.05, 0.4, metals.chrome(), [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.24], axis)); }
  hub.position.z = -3;
  g.add(front, disc, hub, cyl(0.1, 0.1, 5.6, metals.steel(), [0, 0, -1.4], axis));
  g.position.set(0.2, 2.75, 0);
  g.rotation.set(0, -0.92, 0);
  s.add(g);
  return { from: [0.6, 4.6, 14.5], at: [0.05, 2.45, 0], fov: 33 };
}

/** A tangle of cables that leaves a machined comb in good order. */
function order(s) {
  s.add(backdrop("#dbe3b4", 30));
  const rnd = random(23);
  const n = 8, gap = 0.42, R = 0.115;
  const colours = ["#1a1b1d", "#f3f1eb", LIME, "#1a1b1d", "#90939b", "#f3f1eb", "#1a1b1d", LIME];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * gap;
    const pts = [];
    // Behind the comb: loops piled up, each cable resting on the ones below it
    const loops = 6;
    for (let k = 0; k < loops; k++) {
      const a = rnd() * Math.PI * 2;
      const r = 0.7 + rnd() * 1.35;
      pts.push(V(Math.cos(a) * r * 1.15, 0.13 + i * 0.2 + (k % 2) * 0.1, -3.1 + Math.sin(a) * r * 0.85));
    }
    pts.unshift(V((i - 3.5) * 1.5 + rnd(), 0.13, -16), V((i - 3.5) * 0.8, 0.13 + i * 0.06, -7.5));
    pts.push(V(x * 1.15, 0.5, -1.15), V(x, 0.46, -0.6), V(x, 0.45, 0), V(x, 0.45, 0.6), V(x, 0.16, 1.5), V(x, 0.125, 2.4), V(x, 0.125, 5), V(x, 0.125, 12));
    s.add(cable(pts, R, mat(colours[i], { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3 }), 520));
  }
  const W = n * gap + 0.3;
  s.add(box(W, 0.3, 0.72, 0.05, metals.aluminium(), [0, 0.16, 0]));
  for (let i = 0; i <= n; i++) s.add(box(0.15, 0.62, 0.72, 0.04, metals.aluminium(), [(i - n / 2) * gap, 0.5, 0]));
  s.add(box(W, 0.16, 0.72, 0.05, metals.aluminium(), [0, 0.84, 0]));
  for (const x of [-1, 1]) s.add(cyl(0.09, 0.09, 0.05, metals.dark(), [x * (W / 2 - 0.16), 0.935, 0]));
  return { from: [3.1, 8.2, 8.4], at: [0, 0.2, -0.55], fov: 33 };
}

const tickShape = (k = 1) => {
  const t = new THREE.Shape();
  [[-0.42, 0.02], [-0.3, 0.14], [-0.1, -0.06], [0.32, 0.36], [0.44, 0.24], [-0.1, -0.3]].forEach(([x, y], i) => (i ? t.lineTo(x * k, y * k) : t.moveTo(x * k, y * k)));
  return t;
};

/** A rotary card file: everyone you know on one wheel, with the right card on top. */
function contacts(s) {
  s.add(backdrop("#eed2bd"));
  const axis = [0, 0, Math.PI / 2];
  const hubY = 2.1;
  s.add(box(3.9, 0.18, 2.6, 0.08, metals.dark(), [0, 0.09, 0]));
  for (const x of [-1.72, 1.72]) {
    s.add(box(0.14, 2.1, 0.7, 0.06, metals.aluminium(), [x, 1.12, 0]));
    s.add(cyl(0.36, 0.36, 0.14, metals.aluminium(), [x, hubY, 0], axis));
    s.add(cyl(0.6, 0.6, 0.26, mat(APRICOT, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }), [x * 1.13, hubY, 0], axis));
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; s.add(cyl(0.035, 0.035, 0.24, mat(APRICOT, { roughness: 0.35 }), [x * 1.13, hubY + Math.cos(a) * 0.6, Math.sin(a) * 0.6], axis)); }
  }
  s.add(cyl(0.34, 0.34, 3.3, metals.steel(), [0, hubY, 0], axis));
  const card = (ink, accent, name) => canvasTexture(1040, 560, (c, w, h) => {
    c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, w, h);
    c.fillStyle = accent; c.beginPath(); c.roundRect(60, 100, 250, 250, 60); c.fill();
    c.fillStyle = ink; c.beginPath(); c.arc(185, 190, 44, 0, 7); c.fill();
    c.beginPath(); c.arc(185, 330, 82, Math.PI, 0); c.fill();
    c.beginPath(); c.roundRect(370, 118, name, 46, 12); c.fill();
    c.fillStyle = "#8b8882";
    [470, 400, 300].forEach((l, i) => { c.beginPath(); c.roundRect(370, 206 + i * 52, l, 20, 10); c.fill(); });
  });
  const faces = [card("#1b1b1e", "#c9b8ff", 360), card("#1b1b1e", "#ffc29d", 430), card("#1b1b1e", "#d9ee7c", 300)];
  const tabs = [LAVENDER, "#f5f3ee", APRICOT, "#202024", "#f5f3ee", LIME];
  const count = 30;
  for (let i = 0; i < count; i++) {
    // A gap at the front, so that the last card can be read
    const a = i === count - 1 ? -0.24 : 1.35 + (i / (count - 2)) * (Math.PI * 2 - 1.35 - 0.42);
    const g = new THREE.Group();
    g.add(box(2.6, 1.32, 0.03, 0.012, mat("#f8f6f0", { roughness: 0.8 }), [0, 1.08, 0]));
    g.add(mesh(new THREE.PlaneGeometry(2.56, 1.28), mat("#fff", { map: faces[i % 3], roughness: 0.8 }), [0, 1.08, 0.0165]));
    g.add(box(0.5, 0.2, 0.03, 0.012, mat(tabs[i % 6], { roughness: 0.5 }), [-0.95 + (i % 5) * 0.475, 1.8, 0]));
    g.position.y = hubY;
    g.rotation.x = a;
    s.add(g);
  }
  return { from: [3.6, 6.6, 10.6], at: [0, 2.0, 0], fov: 32 };
}

/** A checklist big enough to press. The last one is still on its way. */
function tasks(s) {
  s.add(backdrop("#d6d0ea"));
  const oak = wood("#c99a63", "#6d4218", 5);
  s.add(box(5.2, 0.5, 1.7, 0.1, mat("#ffffff", { map: oak, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 }), [0, 0.25, 0]));
  const g = new THREE.Group();
  g.add(box(4.6, 4.7, 0.42, 0.16, mat("#f5f3ee", { roughness: 0.42 }), [0, 2.35, 0]));
  const lengths = [2.35, 1.75, 2.15, 1.45];
  lengths.forEach((l, i) => {
    const y = 4.0 - i * 1.08, done = i < 3;
    g.add(box(0.86, 0.86, 0.2, 0.1, metals.aluminium(), [-1.6, y, 0.24]));
    g.add(box(0.7, 0.7, 0.2, 0.08, done ? mat([LAVENDER, "#202024", LAVENDER][i], { roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.1 }) : mat("#dedbe6", { roughness: 0.6 }), [-1.6, y, done ? 0.31 : 0.26]));
    if (done) g.add(mesh(extrude(tickShape(0.56), 0.05, 0.015), mat("#faf9f7", { roughness: 0.35 }), [-1.61, y - 0.02, 0.41]));
    g.add(box(l, 0.3, 0.14, 0.07, mat(done ? "#202024" : "#8468d8", { roughness: 0.4 }), [-0.85 + l / 2, y + 0.12, 0.24]));
    g.add(box(l * 0.6, 0.14, 0.1, 0.05, mat("#aaa7b3", { roughness: 0.5 }), [-0.85 + l * 0.3, y - 0.22, 0.23]));
  });
  g.position.set(0, 0.42, -0.1);
  g.rotation.x = -0.12;
  s.add(g);
  // The missing tick, in glass, floating towards its place
  const last = mesh(extrude(tickShape(1.25), 0.22, 0.06), mat(LIME, { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }), [-1.5, 1.35, 1.35], [-0.12, 0.35, 0.12]);
  s.add(last);
  return { from: [4.2, 5.2, 11.6], at: [0, 2.35, 0], fov: 33 };
}

/** A small production line: the same parcel passes three gates, and each one adds its approval. */
function flow(s) {
  s.add(backdrop("#dbe3b4", 30));
  const L = 7.2;
  for (const z of [-0.95, 0.95]) s.add(box(L, 0.34, 0.14, 0.05, metals.aluminium(), [0, 1.0, z]));
  for (const x of [-2.9, 0, 2.9]) for (const z of [-0.95, 0.95]) { s.add(cyl(0.09, 0.09, 0.9, metals.steel(), [x, 0.45, z])); s.add(cyl(0.2, 0.22, 0.08, rubber(), [x, 0.04, z])); }
  s.add(box(L - 0.1, 0.07, 1.74, 0.03, rubber("#232427"), [0, 1.14, 0]));
  s.add(box(L - 0.1, 0.07, 1.74, 0.03, rubber("#232427"), [0, 0.84, 0]));
  for (const x of [-1, 1]) s.add(cyl(0.185, 0.185, 1.74, rubber("#232427"), [x * (L / 2 - 0.05), 0.99, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 24; i++) s.add(box(0.03, 0.012, 1.7, 0.005, rubber("#3a3b3f"), [-L / 2 + 0.2 + i * 0.295, 1.18, 0]));
  const gates = [[-2.1, "#f5f3ee"], [0, "#202024"], [2.1, LIME]];
  gates.forEach(([x, color], i) => {
    const skin = () => mat(color, { roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.12 });
    const arch = new THREE.Shape();
    arch.moveTo(-1.32, 0); arch.lineTo(-1.32, 1.3); arch.absarc(0, 1.3, 1.32, Math.PI, 0, true); arch.lineTo(1.32, 0);
    arch.lineTo(1.08, 0); arch.lineTo(1.08, 1.3); arch.absarc(0, 1.3, 1.08, 0, Math.PI, false); arch.lineTo(-1.08, 0); arch.closePath();
    s.add(mesh(extrude(arch, 0.4, 0.04), skin(), [x - 0.2, 0.05, 0], [0, Math.PI / 2, 0]));
    s.add(cyl(0.2, 0.2, 0.1, metals.chrome(), [x, 2.72, 0]));
    s.add(mesh(new THREE.SphereGeometry(0.16, 32, 20), mat(i < 2 ? LIME : "#f5f3ee", { roughness: 0.15, emissive: i < 2 ? "#c8ff2a" : "#000", emissiveIntensity: 3 }), [x, 2.82, 0]));
  });
  const parcel = (x, color, marks) => {
    const g = new THREE.Group();
    g.add(box(0.86, 0.72, 0.86, 0.06, mat(color, { roughness: 0.55 }), [0, 0.36, 0]));
    for (let i = 0; i < 3; i++) g.add(cyl(0.1, 0.1, 0.03, i < marks ? mat(LAVENDER, { roughness: 0.3 }) : mat("#ffffff", { roughness: 0.5 }), [-0.27 + i * 0.27, 0.73, 0.2]));
    g.position.set(x, 1.18, 0);
    g.rotation.y = 0.08;
    s.add(g);
  };
  parcel(-3.1, "#d9b48a", 0);
  parcel(-1.05, "#d9b48a", 1);
  parcel(1.05, "#d9b48a", 2);
  parcel(3.05, "#d9b48a", 3);
  return { from: [4.6, 7.6, 11.6], at: [0.05, 1.15, 0], fov: 36, tall: { fov: 45 } };
}

export const scenes = { agents, support, code, modules, wheel, order, contacts, tasks, flow };
