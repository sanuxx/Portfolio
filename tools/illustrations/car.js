import * as THREE from "three";
import { V, box, cable, canvasTexture, cyl, lathe, mat, mesh, metals, random } from "./kit.js";

/* An original open-wheel racing car, nose towards +x. Not based on any team's car. */

const LIME = "#c9f03a";
const lerp = THREE.MathUtils.lerp;

/** Joins a row of outlines into one smooth skin with closed ends. */
function loft(rings, material) {
  const n = rings[0].length;
  const pos = [], idx = [];
  rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = i * n + k, b = i * n + ((k + 1) % n);
    idx.push(a, a + n, b, b, a + n, b + n);
  }
  for (const [i, flip] of [[0, false], [rings.length - 1, true]]) {
    const c = rings[i].reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(n);
    const at = pos.length / 3;
    pos.push(c.x, c.y, c.z);
    rings[i].forEach((p) => pos.push(p.x, p.y, p.z));
    for (let k = 0; k < n; k++) { const a = at + 1 + k, b = at + 1 + ((k + 1) % n); idx.push(...(flip ? [at, b, a] : [at, a, b])); }
  }
  // Make sure the skin faces outwards.
  let volume = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => V(...pos.slice(idx[i + k] * 3, idx[i + k] * 3 + 3)));
    volume += a.dot(b.cross(c));
  }
  if (volume < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(g, material);
}

/** A body along x. Each station: x, centre z, half width, bottom, top, squareness. */
function hull(stations, material, steps = 90, around = 56) {
  const curves = stations[0].map((_, k) => new THREE.CatmullRomCurve3(stations.map((s, i) => V(i, s[k], 0)), false, "centripetal"));
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const [x, z, w, lo, hi, n] = curves.map((c) => c.getPoint(i / steps).y);
    const ring = [];
    for (let k = 0; k < around; k++) {
      const a = (k / around) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a), e = 2 / Math.max(2, n);
      ring.push(V(x, (lo + hi) / 2 + ((hi - lo) / 2) * Math.sign(s) * Math.abs(s) ** e, z + w * Math.sign(c) * Math.abs(c) ** e));
    }
    rings.push(ring);
  }
  return loft(rings, material);
}

/** A wing blade across the car. shape(s) gives leading x, y, chord and angle for s from -1 to 1. */
function blade(half, shape, material, thick = 0.09, steps = 60) {
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * 2 - 1;
    const { x, y, chord, angle } = shape(s);
    const ring = [];
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      const c = 0.5 - 0.5 * Math.cos(a);
      const t = thick * (1.48 * Math.sqrt(c) - 0.63 * c - 1.76 * c * c + 1.42 * c ** 3 - 0.51 * c ** 4) + 0.006;
      const px = c * chord, py = (Math.sin(a) >= 0 ? t : -t) * chord * 2 - Math.sin(c * Math.PI) * 0.07 * chord;
      ring.push(V(x - px * Math.cos(angle) + py * Math.sin(angle) * 0, y + px * Math.sin(angle) + py, s * half));
    }
    rings.push(ring);
  }
  return loft(rings, material);
}

export function car() {
  const g = new THREE.Group();
  const paint = mat("#0b0c0f", { metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.035 });
  const carbon = mat("#101114", { roughness: 0.42, metalness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.18 });
  const lime = mat(LIME, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
  const hole = mat("#020202", { roughness: 0.95 });

  // Nose, tub and engine cover
  g.add(hull([
    [2.86, 0, 0.075, 0.2, 0.285, 2.6], [2.6, 0, 0.12, 0.19, 0.345, 2.8], [2.1, 0, 0.165, 0.18, 0.445, 3], [1.5, 0, 0.215, 0.15, 0.56, 3.2],
    [0.95, 0, 0.28, 0.11, 0.645, 3.2], [0.45, 0, 0.345, 0.08, 0.68, 3.2], [-0.05, 0, 0.38, 0.07, 0.69, 3], [-0.5, 0, 0.36, 0.07, 0.74, 2.7],
    [-1.0, 0, 0.28, 0.08, 0.76, 2.4], [-1.6, 0, 0.19, 0.1, 0.66, 2.3], [-2.2, 0, 0.11, 0.17, 0.5, 2.2], [-2.62, 0, 0.055, 0.26, 0.4, 2],
  ], paint, 130, 72));
  // Airbox and spine
  g.add(hull([
    [-0.33, 0, 0.135, 0.74, 1.0, 2.6], [-0.5, 0, 0.15, 0.66, 1.03, 2.5], [-0.9, 0, 0.13, 0.55, 1.0, 2.3], [-1.4, 0, 0.075, 0.5, 0.9, 2.1],
    [-1.9, 0, 0.03, 0.42, 0.78, 2], [-2.35, 0, 0.012, 0.36, 0.68, 2],
  ], paint, 80));
  g.add(mesh(new THREE.SphereGeometry(1, 40, 24), hole, [-0.318, 0.885, 0], [0, 0, 0]));
  g.children.at(-1).scale.set(0.02, 0.095, 0.105);
  g.add(mesh(new THREE.TorusGeometry(1, 0.1, 12, 60), lime, [-0.325, 0.885, 0], [0, Math.PI / 2, 0]));
  g.children.at(-1).scale.set(0.12, 0.108, 0.12);

  // Cockpit, driver and halo
  const seat = mesh(new THREE.SphereGeometry(1, 48, 32), hole, [0.2, 0.665, 0]);
  seat.scale.set(0.44, 0.05, 0.255);
  g.add(seat);
  const rim = mesh(new THREE.TorusGeometry(1, 0.065, 14, 90), carbon, [0.2, 0.69, 0], [Math.PI / 2, 0, 0]);
  rim.scale.set(0.45, 0.262, 0.42);
  g.add(rim);
  g.add(hull([[0.02, 0, 0.12, 0.62, 0.8, 2.4], [-0.15, 0, 0.17, 0.62, 0.86, 2.4], [-0.36, 0, 0.17, 0.62, 0.88, 2.4]], carbon, 20));
  const helmet = mesh(new THREE.SphereGeometry(0.135, 48, 32), lime, [0.13, 0.815, 0]);
  helmet.scale.set(1.12, 1.02, 0.93);
  g.add(helmet);
  const visor = mesh(new THREE.SphereGeometry(0.139, 48, 20, -0.95, 1.9, 1.18, 0.62), mat("#0a0a12", { roughness: 0.05, metalness: 0.7, side: THREE.DoubleSide }), [0.135, 0.815, 0], [0, Math.PI / 2 - Math.PI / 2 + Math.PI / 2, 0]);
  visor.rotation.y = Math.PI;
  visor.scale.set(1.12, 1.02, 0.93);
  g.add(visor);
  const hoop = [V(-0.36, 0.8, -0.235), V(-0.1, 0.93, -0.25), V(0.25, 0.965, -0.225), V(0.52, 0.945, -0.12), V(0.6, 0.935, 0), V(0.52, 0.945, 0.12), V(0.25, 0.965, 0.225), V(-0.1, 0.93, 0.25), V(-0.36, 0.8, 0.235)];
  g.add(cable(hoop, 0.029, carbon, 160));
  g.add(cable([V(0.6, 0.935, 0), V(0.7, 0.8, 0), V(0.8, 0.62, 0)], 0.022, carbon, 40));
  g.add(box(0.12, 0.05, 0.07, 0.015, lime, [-0.42, 1.06, 0]));

  // Sidepods with intakes
  for (const side of [-1, 1]) {
    g.add(hull([
      [0.72, side * 0.52, 0.2, 0.3, 0.6, 3.4], [0.5, side * 0.545, 0.245, 0.2, 0.625, 3.6], [0.05, side * 0.53, 0.27, 0.12, 0.62, 3.4], [-0.6, side * 0.46, 0.25, 0.1, 0.55, 3],
      [-1.25, side * 0.33, 0.18, 0.1, 0.42, 2.6], [-1.85, side * 0.2, 0.1, 0.12, 0.3, 2.4],
    ], paint, 80));
    g.add(box(0.03, 0.17, 0.27, 0.03, hole, [0.728, 0.47, side * 0.525]));
    g.add(cable([V(0.74, 0.585, side * 0.36), V(0.745, 0.59, side * 0.52), V(0.735, 0.58, side * 0.69)], 0.011, lime, 40));
    // Mirrors
    g.add(box(0.075, 0.065, 0.19, 0.022, paint, [0.66, 0.785, side * 0.56]));
    g.add(cable([V(0.64, 0.76, side * 0.5), V(0.6, 0.68, side * 0.43), V(0.55, 0.62, side * 0.36)], 0.009, carbon, 24));
  }

  // Floor
  const plan = new THREE.Shape();
  [[1.12, 0.3], [0.82, 0.72], [0.4, 0.8], [-0.9, 0.8], [-1.38, 0.62], [-2.35, 0.5]].forEach(([x, z], i) => (i ? plan.lineTo(x, z) : plan.moveTo(x, z)));
  [[-2.35, -0.5], [-1.38, -0.62], [-0.9, -0.8], [0.4, -0.8], [0.82, -0.72], [1.12, -0.3]].forEach(([x, z]) => plan.lineTo(x, z));
  g.add(mesh(new THREE.ExtrudeGeometry(plan, { depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 2 }), carbon, [0, 0.075, 0], [Math.PI / 2, 0, 0]));
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) g.add(box(0.36, 0.13, 0.01, 0.004, carbon, [0.92 - i * 0.03, 0.14, side * (0.42 + i * 0.12)], [0, side * -0.22, 0]));

  // Front wing: four blades that dip at the nose and sweep to the endplates
  for (let k = 0; k < 4; k++) {
    g.add(blade(0.96, (s) => {
      const a = Math.abs(s);
      const mid = THREE.MathUtils.smoothstep(a, 0.08, 0.4);
      return {
        x: 3.12 - a * a * 0.34 - k * 0.125,
        y: 0.1 + k * lerp(0.022, 0.052, mid) + (1 - mid) * 0.05,
        chord: k ? 0.155 : 0.25,
        angle: k ? lerp(0.12, 0.3 + k * 0.12, mid) : 0.05,
      };
    }, k === 3 ? lime : carbon, 0.055));
  }
  for (const side of [-1, 1]) {
    const plate = new THREE.Shape();
    plate.moveTo(2.8, 0.05); plate.lineTo(2.22, 0.05); plate.lineTo(2.2, 0.33); plate.quadraticCurveTo(2.5, 0.34, 2.8, 0.13); plate.closePath();
    g.add(mesh(new THREE.ExtrudeGeometry(plate, { depth: 0.012, bevelEnabled: false }), carbon, [0, 0, side * 0.965 - 0.006]));
    g.add(box(0.05, 0.16, 0.03, 0.01, paint, [2.72, 0.17, side * 0.11]));
  }

  // Rear wing
  g.add(blade(0.52, () => ({ x: -2.28, y: 0.86, chord: 0.3, angle: 0.2 }), carbon, 0.07));
  g.add(blade(0.52, () => ({ x: -2.54, y: 0.95, chord: 0.17, angle: 0.72 }), lime, 0.06));
  g.add(blade(0.5, () => ({ x: -2.38, y: 0.42, chord: 0.18, angle: 0.4 }), carbon, 0.06));
  for (const side of [-1, 1]) {
    const plate = new THREE.Shape();
    plate.moveTo(-2.2, 0.96); plate.quadraticCurveTo(-2.4, 1.1, -2.74, 1.1); plate.lineTo(-2.74, 0.8); plate.quadraticCurveTo(-2.72, 0.55, -2.6, 0.3); plate.lineTo(-2.42, 0.3); plate.quadraticCurveTo(-2.42, 0.6, -2.24, 0.72); plate.closePath();
    g.add(mesh(new THREE.ExtrudeGeometry(plate, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 24 }), paint, [0, 0, side * 0.53 - 0.007]));
  }
  g.add(cable([V(-2.3, 0.36, 0), V(-2.36, 0.62, 0), V(-2.44, 0.84, 0)], 0.02, carbon, 40));

  // Wheels
  for (const [x, half, name] of [[1.72, 0.15, "front"], [-1.78, 0.195, "rear"]]) for (const side of [-1, 1]) {
    const w = new THREE.Group();
    const R = 0.36, h = half;
    const tyre = [[0.24, -h * 0.94], [0.27, -h * 1.02], [0.315, -h * 1.02], [0.342, -h * 0.94], [0.356, -h * 0.8], [R, -h * 0.55], [R, h * 0.55], [0.356, h * 0.8], [0.342, h * 0.94], [0.315, h * 1.02], [0.27, h * 1.02], [0.24, h * 0.94], [0.232, 0], [0.24, -h * 0.94]];
    w.add(lathe(tyre, mat("#0c0c0d", { roughness: 0.55 }), [0, 0, 0], [Math.PI / 2, 0, 0]));
    w.add(mesh(new THREE.TorusGeometry(0.293, 0.0052, 8, 120), lime, [0, 0, side * h * 1.018]));
    w.add(lathe([[0, 0.02], [0.05, 0.028], [0.12, 0.012], [0.2, 0.02], [0.238, 0.05], [0.243, 0.02], [0.24, -0.02], [0, -0.02]].reverse(), metals.dark(), [0, 0, side * h * 0.72], [side * Math.PI / 2, 0, 0]));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; w.add(box(0.13, 0.012, 0.01, 0.004, metals.aluminium(), [Math.cos(a) * 0.145, Math.sin(a) * 0.145, side * (h * 0.72 + 0.02)], [0, 0, a])); }
    w.add(cyl(0.026, 0.032, 0.04, lime, [0, 0, side * (h * 0.72 + 0.035)], [Math.PI / 2, 0, 0]));
    const z = side * (name === "front" ? 0.835 : 0.79);
    w.position.set(x, R, z);
    g.add(w);
    // Suspension
    const inner = z - side * h * 0.6;
    const bz = side * (name === "front" ? 0.17 : 0.13);
    const arms = name === "front"
      ? [[x + 0.3, 0.47, 0.5], [x - 0.34, 0.5, 0.5], [x + 0.26, 0.24, 0.24], [x - 0.38, 0.24, 0.24], [x + 0.1, 0.34, 0.4]]
      : [[x + 0.42, 0.45, 0.5], [x - 0.12, 0.42, 0.5], [x + 0.38, 0.22, 0.24], [x - 0.2, 0.24, 0.24], [x - 0.3, 0.3, 0.36]];
    for (const [ax, ay, oy] of arms) {
      const a = V(ax, ay, bz), b = V(x, oy, inner);
      const arm = mesh(new THREE.CylinderGeometry(0.017, 0.017, a.distanceTo(b), 16), carbon);
      arm.position.copy(a).lerp(b, 0.5);
      arm.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      arm.scale.set(1.6, 1, 0.55);
      g.add(arm);
    }
  }
  return g;
}

/** Dark, slightly wet ground. */
export function wetGround() {
  const rnd = random(5);
  const gloss = canvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = "#6a6a6a";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 110;
      const s = rnd() > 0.45 ? 28 : 140;
      const grad = c.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(${s},${s},${s},.5)`);
      grad.addColorStop(1, `rgba(${s},${s},${s},0)`);
      c.fillStyle = grad;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  gloss.colorSpace = THREE.NoColorSpace;
  gloss.wrapS = gloss.wrapT = THREE.RepeatWrapping;
  gloss.repeat.set(9, 9);
  return mesh(new THREE.PlaneGeometry(90, 90), mat("#08080a", { roughness: 0.95, roughnessMap: gloss, specularIntensity: 0.32 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
}

/** A long studio light. */
function strip(from, at, width, height, power, color = "#ffffff") {
  const l = new THREE.RectAreaLight(color, power, width, height);
  l.position.set(...from);
  l.lookAt(...at);
  l.visibleToCameraRays = false;
  return l;
}

/** Three shots. Each is rendered once per light, and the page mixes the lights live. */
export const film = {
  question: {
    camera: { from: [5.6, 0.62, 2.35], at: [1.25, 0.46, -0.1], fov: 23 },
    lights: {
      edge: () => [strip([-3.5, 2.6, -2.6], [0.8, 0.4, 0], 6, 0.12, 44, "#dfe8ff")],
      side: () => [strip([1.5, 1.5, 4.4], [1.4, 0.3, 0], 5, 0.2, 60)],
      top: () => [strip([1, 3.6, 0], [1, 0, 0], 7, 0.3, 30, "#fff3e2")],
    },
  },
  experiment: {
    camera: { from: [0.1, 1.05, 9.6], at: [0.05, 0.72, 0], fov: 22 },
    lights: {
      edge: () => [strip([0, 2.7, -2.6], [0, 0.5, 0], 9, 0.14, 40, "#dfe8ff")],
      top: () => [strip([0, 3.4, 1.1], [0, 0.4, 0], 8, 0.5, 26)],
      front: () => [strip([0.4, 1.7, 5.4], [0, 0.4, 0], 8, 0.5, 34, "#fff3e2")],
    },
  },
  engineer: {
    camera: { from: [6.5, 1.55, 5.6], at: [0.3, 0.5, 0], fov: 23.5 },
    lights: {
      edge: () => [strip([-4.5, 2.6, -3.4], [0, 0.4, 0], 8, 0.2, 40, "#dfe8ff")],
      top: () => [-2, -1, 0, 1, 2].map((i) => strip([i * 1.25, 3.5, 0], [i * 1.25, 0, 0], 0.16, 4, 44)),
      key: () => [strip([5, 2.6, 5.5], [0.8, 0.3, 0], 4.5, 1.1, 40, "#fff0dc")],
    },
  },
};
