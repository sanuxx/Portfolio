import * as THREE from "three";
import { box, cable, contact, cyl, lathe, mat, mesh, metals, type Model, part } from "./kit";

const LIME = "#c9e64a";
const LINES = 5;
/** Seconds: lamps and switches go one by one, then light runs out along the cable. */
const CHECK = 0.16;
const RUN = 3.4;

/** An approval desk: many lines come in, nothing goes out until someone presses the button. */
export function agents(scene: THREE.Scene): Model {
  scene.add(contact(4.6, 3.2, "#39420f"));
  scene.add(box(4.6, 1, 3.2, 0.16, metals.aluminium(), [0, 0.62, 0]));
  scene.add(box(4.3, 0.06, 2.9, 0.03, mat("#1c1d1f", { roughness: 0.55, metalness: 0.4 }), [0, 1.13, 0]));
  for (const x of [-1.8, 1.8]) for (const z of [-1.1, 1.1]) scene.add(cyl(0.2, 0.2, 0.14, mat("#17181a", { roughness: 0.62 }), [x, 0.07, z]));
  for (const x of [-2, 2]) for (const z of [-1.3, 1.3]) scene.add(cyl(0.07, 0.07, 0.05, metals.steel(), [x, 1.165, z]));

  // Button
  const bx = 0.75;
  scene.add(lathe([[0.98, 0], [1.2, 0], [1.2, 0.12], [1.14, 0.2], [1.02, 0.2], [0.98, 0.14], [0.98, 0]], metals.chrome(), [bx, 1.16, 0]));
  const profile = [[0, 0.46]];
  for (let i = 0; i <= 14; i++) {
    const a = ((i / 14) * Math.PI) / 2;
    profile.push([0.8 + Math.sin(a) * 0.14, 0.32 + Math.cos(a) * 0.14]);
  }
  profile.push([0.94, -0.2]);
  profile.reverse(); // bottom to top, so the surface faces outwards
  const capPaint = mat(LIME, { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, emissive: "#a8d818", emissiveIntensity: 0 });
  const cap = new THREE.Group();
  cap.add(lathe(profile, capPaint));
  const tick = new THREE.Shape();
  [[-0.42, 0.02], [-0.3, 0.14], [-0.1, -0.06], [0.32, 0.36], [0.44, 0.24], [-0.1, -0.3]].forEach(([x, y], i) => (i ? tick.lineTo(x, y) : tick.moveTo(x, y)));
  const tickShape = new THREE.ExtrudeGeometry(tick, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4 });
  cap.add(mesh(tickShape, mat("#141414", { roughness: 0.4 }), [0, 0.455, 0], [-Math.PI / 2, 0, 0.3]));
  cap.position.set(bx, 1.16, 0);
  scene.add(cap);

  // A lamp, a switch and a cable for each incoming line
  const colours = ["#1b1c1e", "#f2f0ea", "#1b1c1e", "#8d9099", "#f2f0ea"];
  const off = new THREE.Color("#4b4a40"), amber = new THREE.Color("#ff9d2e"), green = new THREE.Color("#a6e01c");
  const lines = colours.map((colour, i) => {
    const z = -1 + i * 0.5;
    scene.add(cyl(0.1, 0.1, 0.05, metals.chrome(), [-1.75, 1.18, z]));
    const lamp = mat("#4b4a40", { roughness: 0.15, emissive: "#000" });
    scene.add(mesh(new THREE.SphereGeometry(0.075, 24, 14), lamp, [-1.75, 1.2, z]));
    scene.add(cyl(0.12, 0.13, 0.06, metals.steel(), [-1.15, 1.19, z]));
    const lever = new THREE.Group();
    lever.position.set(-1.15, 1.2, z);
    lever.add(cyl(0.05, 0.035, 0.36, metals.chrome(), [0, 0.16, 0]));
    scene.add(lever);
    scene.add(cyl(0.15, 0.15, 0.3, metals.dark(), [-2.42, 0.66, z], [0, 0, Math.PI / 2]));
    // Drawn from the far end, so light travels towards the box.
    const { mesh: wire, light } = cable([
      [-5 - i * 0.6, 0.11, -20], [-4.4 - i * 0.55, 0.11, -9], [-4.7 - i * 0.5, 0.11, -4.5 + (i % 2) * 0.4],
      [-4.2 - i * 0.42, 0.11, z - 0.9], [-3.5, 0.13, z - 0.1], [-2.9, 0.62, z], [-2.45, 0.66, z],
    ], 0.1, colour);
    scene.add(wire);
    return { lamp, lever, light };
  });

  // One line out
  scene.add(cyl(0.24, 0.24, 0.34, metals.dark(), [2.42, 0.66, 0.5], [0, 0, Math.PI / 2]));
  const out = cable([[2.45, 0.66, 0.5], [2.95, 0.62, 0.5], [3.5, 0.19, 0.8], [3.9, 0.17, 2.2], [3.2, 0.17, 4.2], [2.2, 0.17, 8]], 0.17, LIME, 120, "#fbffd9");
  scene.add(out.mesh);

  let depth = 0;
  return {
    view: { from: [3.2, 8.6, 11.4], at: [0.1, 0.35, 0.3], fov: 33 },
    pivot: [bx, 1.55, 0],
    press: { at: [bx, 1.4, 0], r: 1.15 },
    note: [bx, 1.9, -1.9],
    runs: LINES * CHECK + RUN,
    update({ time, delta, mood, since, held, hover }) {
      const active = mood !== "waiting";
      const target = Math.max(held, active ? 1 - part(since, 0.12, 0.45) : 0, hover * 0.18);
      const before = depth;
      depth += (target - depth) * (1 - Math.exp(-delta * (target > depth ? 26 : 11)));
      cap.position.y = 1.16 - depth * 0.17;
      // Breathes while it waits for you.
      capPaint.emissiveIntensity = active ? 0.42 * (1 - part(since, 0.3, 2)) : 0.07 + 0.07 * Math.sin(time * 2.4) + hover * 0.12;

      let moved = Math.abs(depth - before) > 0.0005;
      lines.forEach(({ lamp, lever, light }, i) => {
        const on = active ? part(since, 0.15 + i * CHECK, 0.4 + i * CHECK) : 0;
        const blink = 0.5 + 0.5 * Math.sin(time * 3 - i * 0.9);
        lamp.color.copy(off).lerp(amber, (1 - on) * 0.8).lerp(green, on);
        lamp.emissive.copy(amber).lerp(green, on);
        lamp.emissiveIntensity = on > 0 ? 0.6 + on * 1.4 : 0.25 + blink * 1.3;
        const tilt = 0.42 - on * 0.84;
        if (Math.abs(lever.rotation.z - tilt) > 0.0005) moved = true;
        lever.rotation.z = tilt;
        light.uFlow.value = time * 0.32 + i * 0.37;
        light.uPulse.value += ((mood === "done" ? 0 : active ? 0.35 : 1) - light.uPulse.value) * (1 - Math.exp(-delta * 3));
      });
      const go = LINES * CHECK + 0.1;
      out.light.uFill.value = active ? part(since, go, go + 1.3) * 1.05 : 0;
      out.light.uFlow.value = since * 0.85;
      out.light.uPulse.value = active ? part(since, go, go + 0.4) * (mood === "done" ? 0.45 : 1) : 0;
      return moved;
    },
  };
}
