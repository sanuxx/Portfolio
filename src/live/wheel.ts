import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { copies, cyl, extrude, follow, lathe, mat, mesh, metals, type Model, part, type Triple } from "./kit";

const APRICOT = "#f58a4b";

/** A wheel taken apart along its axle, the way a workshop manual shows it. Spin it, and the brake glows as it stops. */
export function wheel(scene: THREE.Scene): Model {
  const g = new THREE.Group();
  const axis: Triple = [Math.PI / 2, 0, 0]; // lathe axis (y) becomes z, towards the viewer
  const front = new THREE.Group();
  const black = mat("#1a1a1b", { roughness: 0.74 });
  front.add(lathe([
    [1.52, -0.56], [1.6, -0.63], [1.8, -0.7], [2.02, -0.7], [2.2, -0.63], [2.28, -0.54], [2.31, -0.44],
    [2.31, -0.3], [2.25, -0.29], [2.25, -0.22], [2.32, -0.21], [2.32, -0.04], [2.26, -0.035], [2.26, 0.035], [2.32, 0.04], [2.32, 0.21],
    [2.25, 0.22], [2.25, 0.29], [2.31, 0.3], [2.31, 0.44], [2.28, 0.54], [2.2, 0.63], [2.02, 0.7], [1.8, 0.7], [1.6, 0.63], [1.52, 0.56],
    [1.5, 0.4], [1.5, -0.4], [1.52, -0.56],
  ], black, [0, 0, 0], axis));
  const tread = (z: number, turn: number, depth: number) => {
    const places: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    for (let i = 0; i < 76; i++) {
      const a = (i / 76) * Math.PI * 2;
      o.position.set(Math.cos(a) * 2.325, Math.sin(a) * 2.325, z);
      o.rotation.set(0, 0, a - Math.PI / 2);
      o.rotateY(turn);
      o.updateMatrix();
      places.push(o.matrix.clone());
    }
    return copies(new RoundedBoxGeometry(0.13, 0.05, depth, 2, 0.012), black, places);
  };
  front.add(tread(-0.44, 0.35, 0.27), tread(0.44, -0.35, 0.27), tread(-0.125, 0.5, 0.15), tread(0.125, -0.5, 0.15));
  for (const r of [1.72, 2.1]) front.add(mesh(new THREE.TorusGeometry(r, 0.012, 8, 120), black, [0, 0, 0.705]));
  // Alloy rim
  const alloy = mat("#d5d7da", { metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.05 });
  front.add(lathe([[1.44, -0.54], [1.54, -0.56], [1.55, -0.5], [1.4, -0.42], [1.34, 0], [1.4, 0.4], [1.55, 0.5], [1.55, 0.57], [1.49, 0.6], [1.42, 0.52], [1.36, 0.42], [1.29, 0], [1.35, -0.42], [1.44, -0.54]], alloy, [0, 0, 0], axis));
  for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
    const spoke = new THREE.Shape();
    spoke.moveTo(0.22, side * 0.05); spoke.lineTo(1.42, side * 0.2); spoke.lineTo(1.42, side * 0.36); spoke.lineTo(0.3, side * 0.24); spoke.closePath();
    front.add(mesh(extrude(spoke, 0.12, 0.035), alloy, [0, 0, 0.3], [0, 0, (i / 5) * Math.PI * 2 + Math.PI / 2]));
  }
  front.add(cyl(0.38, 0.42, 0.24, alloy, [0, 0, 0.36], axis), cyl(0.19, 0.19, 0.06, mat(APRICOT, { roughness: 0.3, clearcoat: 1 }), [0, 0, 0.5], axis));
  const nut = metals.dark();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; front.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 6), nut, [Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0.5], axis)); }
  front.position.z = 1.9;

  // Drilled brake disc. The caliper stays still while the disc turns.
  const ring = new THREE.Shape().absarc(0, 0, 1.2, 0, Math.PI * 2) as THREE.Shape;
  ring.holes.push(new THREE.Path().absarc(0, 0, 0.58, 0, Math.PI * 2, true) as THREE.Path);
  for (let i = 0; i < 16; i++) for (let k = 0; k < 3; k++) {
    const a = (i / 16) * Math.PI * 2 + k * 0.13, r = 0.74 + k * 0.17;
    ring.holes.push(new THREE.Path().absarc(Math.cos(a) * r, Math.sin(a) * r, 0.035, 0, Math.PI * 2, true) as THREE.Path);
  }
  const disc = new THREE.Group();
  const iron = metals.steel();
  iron.emissive.set("#ff3a00");
  const cold = iron.color.clone(), hot = new THREE.Color("#5a1200");
  iron.emissiveIntensity = 0;
  const plate = new THREE.ExtrudeGeometry(ring, { depth: 0.06, bevelEnabled: false, curveSegments: 20 });
  for (const z of [-0.12, 0.04]) disc.add(mesh(plate, iron, [0, 0, z]));
  disc.add(lathe([[0.62, 0], [0.62, 0.1], [0.5, 0.14], [0.48, 0.34], [0.2, 0.34], [0.2, 0.28]], metals.dark(), [0, 0, 0], axis));
  const arc = new THREE.Shape();
  arc.absarc(0, 0, 1.36, -0.42, 0.42, false);
  arc.absarc(0, 0, 0.8, 0.36, -0.36, true);
  arc.closePath();
  const caliper = mesh(extrude(arc, 0.42, 0.05), mat(APRICOT, { roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }), [0, 0, -1.3], [0, 0, 0.5]);
  disc.position.z = -1.1;

  const hub = new THREE.Group();
  hub.add(cyl(0.62, 0.62, 0.14, metals.steel(), [0, 0, 0], axis), cyl(0.34, 0.36, 0.5, metals.dark(), [0, 0, -0.3], axis), cyl(0.2, 0.2, 0.24, metals.chrome(), [0, 0, 0.16], axis));
  const stud = metals.chrome();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; hub.add(cyl(0.05, 0.05, 0.4, stud, [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.24], axis)); }
  hub.position.z = -3;
  g.add(front, disc, caliper, hub, cyl(0.1, 0.1, 5.6, metals.steel(), [0, 0, -1.4], axis));
  g.position.set(0.2, 2.75, 0);
  g.rotation.y = -0.92;
  scene.add(g);

  let speed = 0, angle = 0, heat = 0;
  return {
    view: { from: [0.6, 4.6, 14.5], at: [0.05, 2.45, 0], fov: 33 },
    pivot: [-1.73, 2.75, 1.47],
    press: { at: [-1.3, 2.75, 1.15], r: 2 },
    note: [1.9, 4.5, -0.6],
    shade: 0.1,
    runs: 4.4,
    update({ delta, mood, since, held, hover }) {
      const braking = mood === "running" ? part(since, 1.9, 4.2) : 0;
      const target = mood === "running" ? 15 * part(since, 0, 1.5) * (1 - braking) : mood === "done" ? 0 : 0.35 + hover * 0.9;
      speed = follow(speed, target * (1 - held), 6, delta);
      angle -= speed * delta;
      for (const part of [front, disc, hub]) part.rotation.z = angle;
      // Hot from the first touch of the brake, and slow to cool.
      heat = follow(heat, mood === "running" ? part(since, 1.9, 3.3) * (1 - part(since, 3.9, 4.4) * 0.4) : 0, mood === "running" ? 8 : 0.9, delta);
      iron.emissiveIntensity = heat * 0.95;
      iron.color.copy(cold).lerp(hot, Math.min(1, heat * 1.2));
      return false; // Round things cast the same shadow while they turn.
    },
  };
}
