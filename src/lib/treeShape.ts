import * as THREE from "three";
import { randomFrom } from "./random";

/** The longest way from the ground to a tip, in metres */
export const FULL = 14.5;

/** The whole grown tree. Every point knows how far along the way from the ground it is (`way`),
 *  so the shaders can show the tree at any age. */
export function shapeTree() {
  const rnd = randomFrom(41), V = THREE.Vector3, up = new V(0, 1, 0);
  const centre: number[] = [], normal: number[] = [], along: number[] = [], uv: number[] = [], grow: number[] = [], index: number[] = [];
  // Leaves: where, which way, and size, way, time to fall, picture (0 one leaf, 1 a twig), chance
  const at: number[] = [], to: number[] = [], life: number[] = [], roll: number[] = [];
  const tips: THREE.Vector3[] = [];
  const leaf = (p: THREE.Vector3, d: THREE.Vector3, size: number, way: number, fall: number, twig: number) => {
    at.push(p.x, p.y, p.z); to.push(d.x, d.y, d.z); life.push(size, way, fall, twig); roll.push(rnd() * 6.283, rnd());
  };
  const around = (d: THREE.Vector3, angle: number, spread: number) => {
    const side = new V().crossVectors(d, Math.abs(d.y) > 0.9 ? new V(1, 0, 0) : up).normalize().applyAxisAngle(d, angle);
    return d.clone().multiplyScalar(Math.cos(spread)).addScaledVector(side, Math.sin(spread)).normalize();
  };

  const branch = (from: THREE.Vector3, heading: THREE.Vector3, long: number, r0: number, r1: number, way: number, depth: number) => {
    const steps = Math.max(3, Math.round(long / (depth ? 0.34 : 0.1))), sides = depth <= 0 ? 16 : depth === 1 ? 10 : depth === 2 ? 7 : 4;
    const p = from.clone(), d = heading.clone().normalize(), bend = new V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), first = centre.length / 3;
    const x = new V().crossVectors(d, Math.abs(d.y) > 0.9 ? new V(1, 0, 0) : up).normalize(), y = new V();
    for (let i = 0; i <= steps; i++) {
      // The trunk is finer near the ground, where the sprout is only a few centimetres tall
      const part = (n: number) => (depth === 0 ? Math.pow(n / steps, 2.4) : n / steps), k = part(i), r = r0 + (r1 - r0) * k;
      x.addScaledVector(d, -x.dot(d)).normalize(); y.crossVectors(d, x);
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2, n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a));
        // The foot of the trunk spreads into the roots
        const foot = depth === 0 ? 1 + Math.exp(-(k * long) / 0.42) * (0.75 + 0.45 * Math.cos(a * 5 + 1)) + 0.05 * Math.sin(a * 3 + k * 5) : 1;
        centre.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); along.push(d.x, d.y, d.z);
        uv.push((s / sides) * Math.max(1, Math.round(r0 * 6)), (way + k * long) * 0.55); grow.push(way + k * long, r * foot);
        if (i && s) { const c = first + i * (sides + 1) + s, q = c - sides - 1; index.push(q - 1, q, c - 1, q, c, c - 1); }
      }
      if (i === steps) break;
      // Leaves along the thinner branches. Those on the inside fall when the tree is older.
      const w = way + k * long;
      if (depth >= 2) for (let n = 0; n < (depth > 2 ? 2 : 1); n++) leaf(p, around(d, rnd() * 6.283, 0.5 + rnd() * 0.9), 0.75 + rnd() * 0.45, w, depth > 2 ? 99 : 5, 1);
      else if (depth === 1) leaf(p, around(d, rnd() * 6.283, 0.8 + rnd() * 0.5), 0.8 + rnd() * 0.3, w, 2.6, 1);
      p.addScaledVector(d, long * (part(i + 1) - k));
      bend.x += (rnd() - 0.5) * 0.9; bend.y += (rnd() - 0.5) * 0.9; bend.z += (rnd() - 0.5) * 0.9; bend.clampLength(0, 1);
      d.addScaledVector(bend, depth < 0 ? 0.05 : depth === 0 ? 0.03 * k : 0.085);
      if (depth > 0) d.addScaledVector(up, 0.02);
      if (depth < 0) d.y = -0.07 - k * 0.07;
      d.normalize();
      // Side branches on the way
      if (depth > 0 && depth < 4 && k > 0.3 && rnd() < [0, 0.3, 0.3, 0.16][depth]) branch(p, around(d, rnd() * 6.283, 0.6 + rnd() * 0.5), long * (0.45 + rnd() * 0.2), r * 0.5, r * 0.14, w, depth + 1);
    }
    return { p, d, way: way + long };
  };
  const split = (from: THREE.Vector3, d: THREE.Vector3, r: number, way: number, depth: number) => {
    if (depth > 4 || way > FULL - 0.8) {
      tips.push(from.clone());
      for (let i = 0; i < 4; i++) leaf(from, around(d, rnd() * 6.283, rnd() * 1.1), 0.8 + rnd() * 0.45, way, 99, 1);
      return;
    }
    const many = depth === 1 ? 6 : rnd() < 0.45 ? 3 : 2, turn = rnd() * 6.283;
    for (let i = 0; i < many; i++) {
      const spread = depth === 1 ? (i ? 0.72 + rnd() * 0.36 : 0.12) : 0.3 + rnd() * 0.4;
      const long = Math.min(FULL - 0.3 - way, [0, 3.6, 2.9, 2.3, 1.7][depth] * (0.8 + rnd() * 0.4)), thick = r * (depth === 1 ? 0.5 : 0.68) * (0.85 + rnd() * 0.25);
      const end = branch(from, around(d, turn + (i / many) * 6.283, spread), long, thick, thick * 0.62, way, depth);
      split(end.p, end.d, thick * 0.62, end.way, depth + 1);
    }
  };
  const trunk = branch(new V(0, -0.02, 0), new V(0.02, 1, 0.01), 3.1, 0.52, 0.38, 0, 0);
  split(trunk.p, trunk.d, 0.4, trunk.way, 1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + rnd() * 0.5; branch(new V(Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3), new V(Math.cos(a), -0.25, Math.sin(a)), 1.7 + rnd() * 1.6, 0.17, 0.02, 3.5 + rnd(), -1); }

  // The plant's first leaves, one by one, and then the twigs of the young tree
  for (const [way, a] of [[0.012, 0.15], [0.016, 3.3], [0.09, 1.9], [0.1, 5]]) leaf(new V(), new V(Math.cos(a), way > 0.05 ? 1.5 : 0.75, Math.sin(a) * 0.8).normalize(), way > 0.05 ? 0.05 : 0.085, way, 50, 0);
  const first = [ [0.2, 0.09, 0.4], [0.27, 0.11, 3.4], [0.36, 0.13, 1.9], [0.46, 0.16, 5], [0.58, 0.19, 0.9], [0.7, 0.2, 3.9]];
  for (const [way, size, a] of first) leaf(new V(0.02 * way, way - 0.02, 0.01 * way), new V(Math.cos(a), 0.62, Math.sin(a) * 0.8).normalize(), size, way, way < 0.15 ? 1.1 : 1.6, 0);
  for (let i = 0; i < 74; i++) { const way = 0.75 + (i / 74) * 2.2, a = i * 2.4; leaf(new V(0.02 * way, way, 0.01 * way), new V(Math.cos(a), 0.35 + rnd() * 0.8, Math.sin(a)).normalize(), 0.45 + rnd() * 0.45, way, 2.5 + rnd(), 1); }

  const wood = new THREE.BufferGeometry(), put = (g: THREE.BufferGeometry, name: string, data: number[], n: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
  put(wood, "position", centre, 3); put(wood, "normal", normal, 3); put(wood, "along", along, 3); put(wood, "uv", uv, 2); put(wood, "grow", grow, 2);
  wood.setIndex(index);
  const leaves = new THREE.InstancedBufferGeometry(), card = new THREE.PlaneGeometry(1, 1, 2, 3).translate(0, 0.5, 0);
  leaves.index = card.index; leaves.setAttribute("position", card.getAttribute("position")); leaves.setAttribute("uv", card.getAttribute("uv"));
  for (const [name, data, n] of [["at", at, 3], ["to", to, 3], ["life", life, 4], ["roll", roll, 2]] as const) leaves.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(data), n));
  leaves.instanceCount = at.length / 3;
  return { wood, leaves, tips };
}
