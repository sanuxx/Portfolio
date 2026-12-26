import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Repeatable random numbers. */
export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0, ...o });
export const metals = {
  aluminium: () => mat("#c9cbce", { metalness: 1, roughness: 0.3 }),
  dark: () => mat("#2b2c2f", { metalness: 0.9, roughness: 0.38 }),
  chrome: () => mat("#e8e9eb", { metalness: 1, roughness: 0.07 }),
  steel: () => mat("#a9abaf", { metalness: 1, roughness: 0.22 }),
  brass: () => mat("#d6a84e", { metalness: 1, roughness: 0.24 }),
};
export const rubber = (color = "#17181a") => mat(color, { roughness: 0.62 });

export function mesh(geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...position);
  m.rotation.set(...rotation);
  return m;
}
export const box = (w, h, d, r, material, position, rotation) =>
  mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), material, position, rotation);
export const cyl = (r1, r2, h, material, position, rotation, open = false) =>
  mesh(new THREE.CylinderGeometry(r1, r2, h, 72, 1, open), material, position, rotation);
export const lathe = (points, material, position, rotation) =>
  mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 144), material, position, rotation);
export const cable = (points, radius, material, segments = 260) =>
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, "centripetal"), segments, radius, 16), material);

export function canvasTexture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function wood(light, dark, seed = 3) {
  const rnd = random(seed);
  return canvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = light;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = rnd() * h;
      const amp = 4 + rnd() * 16;
      const phase = rnd() * 6;
      c.beginPath();
      for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x / 210 + phase) * amp + Math.sin(x / 61 + phase * 3) * 1.6);
      c.strokeStyle = dark;
      c.globalAlpha = 0.05 + rnd() * 0.22;
      c.lineWidth = 0.6 + rnd() * 3;
      c.stroke();
    }
    c.globalAlpha = 1;
  });
}

/** A seamless paper backdrop that curves from floor to wall. */
export function backdrop(color, depth = 7) {
  const shape = [];
  for (let z = 26; z > -depth; z -= 2) shape.push([z, 0]);
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 0.5;
    shape.push([-depth - Math.sin(a) * 6, 6 - Math.cos(a) * 6]);
  }
  shape.push([-depth - 6, 40]);
  const pos = [], idx = [];
  shape.forEach(([z, y], i) => {
    pos.push(-60, y, z, 60, y, z);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(g, mat(color, { roughness: 0.9, side: THREE.DoubleSide }));
}

/** A photo studio: one large softbox on the left, a strip on the right, a panel overhead. */
export function studio() {
  const w = 512, h = 256;
  const data = new Float32Array(w * h * 4);
  const lamps = [
    // centre u, centre v, half width, half height, brightness
    [0.4, 0.7, 0.075, 0.13, 15], [0.86, 0.64, 0.02, 0.2, 9], [0.62, 0.9, 0.16, 0.05, 7],
  ];
  const soft = (d, half) => 1 - THREE.MathUtils.smoothstep(Math.abs(d), half * 0.86, half);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h;
    let l = 0.34 + 0.3 * v;
    for (const [cu, cv, hw, hh, b] of lamps) l += b * soft(u - cu, hw) * soft(v - cv, hh);
    data.set([l, l * 0.99, l * 0.97, 1], (y * w + x) * 4);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
