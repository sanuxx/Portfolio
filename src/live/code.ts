import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { box, contact, copies, cyl, follow, mat, mesh, metals, type Model, part, picture } from "./kit";

const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

function screen() {
  return picture(1600, 1000, (c, w, h) => {
    c.fillStyle = "#15161a";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#1d1f25";
    c.fillRect(0, 0, 300, h);
    c.fillRect(0, 0, w, 54);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.arc(32 + i * 30, 27, 9, 0, 7); c.fill(); });
    c.font = "600 25px Consolas, Menlo, monospace";
    const files = ["src", "  auth", "    session.ts", "    tokens.ts", "  api", "    routes.ts", "    guard.ts", "  lib", "    crypto.ts", "tests", "package.json"];
    files.forEach((f, i) => { c.fillStyle = i === 6 ? "#ffb285" : "#8b8f9a"; c.fillText(f, 26, 108 + i * 42); });
    const tone: Record<string, string> = { k: "#ff9d6b", f: "#8ec5ff", s: "#a8dc7a", t: "#d9dbe2", c: "#7d8390" };
    // Made up for this picture. It is not from any real project.
    const lines: [string, string][][] = [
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
    lines.forEach((l, i) => {
      const y = 116 + i * 54;
      c.fillStyle = "#4c505a";
      c.fillText(String(i + 1).padStart(2), 322, y);
      let x = 384;
      l.forEach(([k, str]) => { c.fillStyle = tone[k]; c.fillText(str, x, y); x += c.measureText(str).width; });
    });
  });
}

/** A laptop full of code, with a real lock in front of it. The scan finds one line, fixes it, and the lock closes. */
export function code(scene: THREE.Scene): Model {
  scene.add(contact(4.6, 3.1, "#5b3216"));
  const body = mat("#8b8e94", { metalness: 1, roughness: 0.34 });
  scene.add(box(4.6, 0.16, 3.1, 0.07, body, [0, 0.1, 0]), box(4.05, 0.02, 1.5, 0.01, mat("#141517", { roughness: 0.7 }), [0, 0.176, -0.45]));
  const key = mat("#1e1f22", { roughness: 0.55 });
  const keys: THREE.Matrix4[] = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 14; i++) keys.push(at(-1.85 + i * 0.2846, 0.2, -1.03 + row * 0.29));
  scene.add(copies(new RoundedBoxGeometry(0.25, 0.05, 0.24, 2, 0.02), key, keys));
  for (const [x, w] of [[-1.8, 0.24], [-1.52, 0.24], [-1.24, 0.24], [-0.94, 0.3], [0.02, 1.52], [0.98, 0.3], [1.27, 0.24], [1.55, 0.24], [1.82, 0.24]]) scene.add(box(w, 0.05, 0.24, 0.02, key, [x, 0.2, 0.13]));
  scene.add(box(1.5, 0.012, 0.92, 0.006, mat("#7d8086", { metalness: 1, roughness: 0.42 }), [0, 0.181, 0.92]));

  const lid = new THREE.Group();
  lid.add(box(4.6, 3, 0.1, 0.045, body, [0, 1.5, 0]), box(4.5, 2.9, 0.02, 0.01, mat("#08080a", { roughness: 0.2 }), [0, 1.5, 0.046]));
  lid.add(mesh(new THREE.PlaneGeometry(4.3, 2.69), mat("#000", { roughness: 0.3, emissive: "#ffffff", emissiveMap: screen(), emissiveIntensity: 1.15 }), [0, 1.52, 0.0575]));
  const light = (color: string, w: number, h: number, x: number, y: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.set(x, y, 0.063);
    lid.add(m);
    return m;
  };
  // Positions on the screen picture, from its 1600 by 1000 pixels
  const row = (y: number) => 1.52 + (0.5 - y / 1000) * 2.69;
  const beam = light("#ffd2ad", 3.49, 0.05, 0.4, row(60));
  const trail = light("#ff8f4a", 3.49, 0.5, 0.4, row(60));
  const flag = light("#ff6a1f", 3.49, 0.135, 0.4, row(593));
  const found = new THREE.Color("#ff6a1f"), fixed = new THREE.Color("#4fd04a");
  lid.position.set(0, 0.17, -1.52);
  lid.rotation.x = -0.3;
  scene.add(lid, cyl(0.075, 0.075, 3.6, metals.dark(), [0, 0.17, -1.52], [0, 0, Math.PI / 2]));

  // Padlock
  const lock = new THREE.Group();
  lock.add(box(1.3, 1.08, 0.52, 0.13, metals.brass(), [0, 0.54, 0]), box(1.31, 0.09, 0.53, 0.04, mat("#b98d3a", { metalness: 1, roughness: 0.4 }), [0, 0.88, 0]));
  const u = [new THREE.Vector3(-0.38, 0.6, 0), new THREE.Vector3(-0.38, 1.35, 0)];
  for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; u.push(new THREE.Vector3(Math.cos(a) * 0.38, 1.42 + Math.sin(a) * 0.4, 0)); }
  u.push(new THREE.Vector3(0.38, 1.35, 0), new THREE.Vector3(0.38, 0.95, 0));
  // Turns around its left leg, like a real one
  const shackle = new THREE.Group();
  const bow = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(u, false, "centripetal"), 90, 0.105, 18), metals.chrome(), [0.38, 0, 0]);
  shackle.add(bow, cyl(0.105, 0.105, 0.01, metals.chrome(), [0.76, 0.95, 0]));
  shackle.position.x = -0.38;
  lock.add(shackle);
  for (const x of [-0.38, 0.38]) lock.add(cyl(0.15, 0.15, 0.05, metals.steel(), [x, 1.09, 0]));
  const plug = new THREE.Group();
  plug.add(cyl(0.21, 0.21, 0.03, metals.steel(), [0, 0, 0], [Math.PI / 2, 0, 0]), cyl(0.065, 0.065, 0.02, mat("#050505"), [0, 0.04, 0.016], [Math.PI / 2, 0, 0]), box(0.055, 0.17, 0.02, 0.008, mat("#050505"), [0, -0.05, 0.016]));
  plug.position.set(0, 0.46, 0.265);
  lock.add(plug);
  lock.position.set(1.15, 0, 2.55);
  lock.rotation.y = -0.38;
  const under = contact(1.3, 0.52, "#5b3216");
  under.position.set(1.15, 0.005, 2.55);
  under.rotation.z = -0.38;
  scene.add(lock, under);

  let open = 1, turn = 0;
  return {
    view: { from: [-3.3, 5.4, 12.2], at: [0.15, 1.2, 0.3], fov: 34 },
    pivot: [1.046, 0.46, 2.81],
    press: { at: [1.15, 0.85, 2.55], r: 1 },
    note: [1.3, 0, 4.3],
    runs: 3,
    update({ time, delta, mood, since, held, hover }) {
      const active = mood !== "waiting";
      const before = open;
      open = follow(open, Math.max(0, (active ? 1 - part(since, 2.5, 2.72) : 1) - held), 22, delta);
      shackle.position.y = open * 0.34;
      shackle.rotation.y = part(open, 0.35, 1) * -0.55;
      // The keyhole is the next doorway, so it is upright again before the camera reaches it.
      turn = follow(turn, active ? part(since, 0, 0.3) * (1 - part(since, 2.5, 2.8)) : hover * 0.18 * (1 - held), 16, delta);
      plug.rotation.z = -turn * Math.PI * 0.5;

      const scan = active ? Math.min(1, Math.max(0, (since - 0.35) / 1.75)) : 0;
      const seen = scan > 0 && scan < 1 ? 1 : 0;
      const y = 60 + scan * 930;
      beam.position.y = row(y);
      trail.position.y = row(y) + 0.25;
      beam.material.opacity = seen * 0.9;
      trail.material.opacity = seen * 0.16 * Math.min(1, scan * 6);
      flag.material.color.copy(found).lerp(fixed, active ? part(since, 2.1, 2.45) : 0);
      flag.material.opacity = active ? part(y, 590, 620) * (0.34 + (since < 2.1 ? Math.sin(time * 14) * 0.1 : 0)) : 0;
      return Math.abs(open - before) > 0.0005;
    },
  };
}
