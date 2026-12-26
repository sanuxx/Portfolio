import * as THREE from "three";
import { box, contact, extrude, follow, glass, mat, mesh, type Model, part, picture, random } from "./kit";

const LAVENDER = "#a98ff0";

/** A pile of documents with a glass speech bubble. Ask, and the page holding the answer slides out. */
export function support(scene: THREE.Scene): Model {
  scene.add(contact(3.5, 4.5, "#2b2350"));
  const rnd = random(11);
  let y = 0;
  for (const [color, w, d, h, turn] of [["#2a2440", 3.5, 4.5, 0.5, 0.06], [LAVENDER, 3.3, 4.3, 0.42, -0.1]] as const) {
    const g = new THREE.Group();
    const cover = mat(color, { roughness: 0.6 });
    g.add(box(w, 0.06, d, 0.025, cover, [0, 0.03, 0]), box(w, 0.06, d, 0.025, cover, [0, h - 0.03, 0]), box(0.08, h, d, 0.035, cover, [-w / 2 + 0.03, h / 2, 0]));
    const paper = mat("#e9e3d5", { roughness: 0.9 });
    for (let i = 0; i < 9; i++) g.add(box(w - 0.18, (h - 0.12) / 9 - 0.006, d - 0.16, 0.004, paper, [-0.02 + rnd() * 0.012, 0.06 + ((i + 0.5) * (h - 0.12)) / 9, rnd() * 0.012]));
    g.position.y = y;
    g.rotation.y = turn;
    scene.add(g);
    y += h;
  }

  const print = (seed: number) => {
    const r = random(seed);
    return picture(1024, 1448, (c, w, h) => {
      c.fillStyle = "#fbfaf6";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#26252b";
      c.fillRect(110, 120, 520, 44);
      c.fillStyle = "#55535c";
      for (let i = 0; i < 30; i++) {
        if (i % 8 === 7) continue;
        const end = i % 8 === 6 ? 520 : 900;
        for (let x = 110; x < end; ) {
          const l = 24 + r() * 76;
          c.fillRect(x, 242 + i * 37, Math.min(l, end - x), 11);
          x += l + 13;
        }
      }
    });
  };
  const sheet = mat("#f8f6f0", { roughness: 0.85 });
  const face = (map: THREE.Texture) => {
    const m = mesh(new THREE.PlaneGeometry(2.88, 4.08), mat("#fff", { map, roughness: 0.85 }), [0, 0.011, 0], [-Math.PI / 2, 0, 0]);
    m.castShadow = false;
    return m;
  };
  const answer = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const g = i === 13 ? answer : new THREE.Group();
    g.add(box(2.9, 0.018, 4.1, 0.004, sheet));
    if (i === 25) g.add(face(print(5)));
    if (i === 13) g.add(face(print(8)));
    g.position.set((rnd() - 0.5) * 0.12, y + 0.01, (rnd() - 0.5) * 0.12);
    g.rotation.y = 0.05 + (rnd() - 0.5) * 0.13;
    scene.add(g);
    y += 0.02;
  }
  // The passage that answers the question, marked on the page that slides out.
  const ink = mat("#8f5cff", { roughness: 0.8, transparent: true, opacity: 0, emissive: "#8f5cff", emissiveIntensity: 0.35 });
  const marks = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.095), ink);
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.014, 2.04 - (1448 - (247 + (24 + i) * 37)) * (4.08 / 1448));
    answer.add(m);
    return m;
  });
  const rest = answer.position.clone();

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
  const pane = mesh(extrude(b, 0.42, 0.08), glass("#8f6df2", 0.5), [0, 0, -0.21]);
  pane.castShadow = false;
  pane.renderOrder = 2;
  bubble.add(pane);
  const dots = [-1, 0, 1].map((i) => {
    const m = mesh(new THREE.SphereGeometry(0.17, 32, 24), mat(i ? "#ffffff" : "#6b46e0", { roughness: 0.25, emissive: i ? "#b9a4ff" : "#5b34dd", emissiveIntensity: 0.15 }), [i * 0.58, 0, 0]);
    bubble.add(m);
    return m;
  });
  const height = y + h + 0.54;
  bubble.position.set(0.1, height, 0.35);
  bubble.rotation.y = 0.22;
  scene.add(bubble);

  let slide = 0, nod = 0;
  return {
    view: { from: [3.5, 6.4, 10], at: [0.05, 1.6, 0], fov: 34 },
    pivot: [0.1, 2.8, 0.35],
    press: { at: [0.1, 2.8, 0.35], r: 1.15 },
    note: [0.1, 4, 0.35],
    runs: 2.5,
    update({ time, delta, mood, since, hover }) {
      const active = mood !== "waiting";
      const before = slide;
      slide = follow(slide, active ? part(since, 0.5, 1.5) : 0, 14, delta);
      answer.position.set(rest.x - slide * 0.12, rest.y, rest.z + slide * 1.8);
      const lit = active ? part(since, 1.5, 2.3) : 0;
      ink.opacity = lit * 0.45;
      marks.forEach((m, i) => {
        const wide = Math.max(0.001, part(lit, i * 0.25, 0.5 + i * 0.25) * 2.2);
        m.scale.x = wide;
        m.position.x = -1.13 + wide / 2;
      });
      // Typing while it searches, a slow breath while it waits.
      const busy = mood === "running" ? 1 : 0.3;
      dots.forEach((d, i) => {
        d.position.y = Math.max(0, Math.sin(time * (mood === "running" ? 8 : 2.4) - i * 0.9)) * 0.2 * busy;

      });
      nod = follow(nod, active ? 1 - part(since, 0.1, 0.5) : hover * 0.35, 14, delta);
      bubble.scale.setScalar(1 - nod * 0.05);
      return Math.abs(slide - before) > 0.0004;
    },
  };
}
