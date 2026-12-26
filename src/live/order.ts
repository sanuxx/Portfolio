import * as THREE from "three";
import { box, cyl, follow, mat, metals, type Model, part, random } from "./kit";

const LIME = "#c9e64a";
const N = 300; // points along a cable
const JOINT = 215; // the last of them behind the comb
const SIDES = 12;

/** A cable that can move from one path to another. Its shape is worked out on the graphics card. */
function strand(tangled: THREE.Vector3[], straight: THREE.Vector3[], radius: number, color: string, order: { value: number }, time: { value: number }, pulse: { value: number }) {
  const data = new Float32Array((N + 1) * 2 * 4);
  [tangled, straight].forEach((path, row) => path.forEach((p, i) => data.set([p.x, p.y, p.z, 1], (row * (N + 1) + i) * 4)));
  const paths = new THREE.DataTexture(data, N + 1, 2, THREE.RGBAFormat, THREE.FloatType);
  paths.needsUpdate = true;

  const at = new Float32Array((N + 1) * (SIDES + 1) * 2);
  const index: number[] = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= SIDES; j++) {
    const v = i * (SIDES + 1) + j;
    at.set([i, (j / SIDES) * Math.PI * 2], v * 2);
    if (i < N && j < SIDES) index.push(v, v + SIDES + 1, v + 1, v + 1, v + SIDES + 1, v + SIDES + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N + 1) * (SIDES + 1) * 3), 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array((N + 1) * (SIDES + 1) * 3), 3));
  geometry.setAttribute("aAt", new THREE.BufferAttribute(at, 2));
  geometry.setIndex(index);

  const uniforms = { uPaths: { value: paths }, uOrder: order, uTime: time, uPulse: pulse, uShift: { value: Math.random() } };
  const shape = `#include <common>
    attribute vec2 aAt; uniform sampler2D uPaths; uniform float uOrder; varying float vAlong;
    vec3 spot(int i) {
      i = clamp(i, 0, ${N});
      // It straightens from the comb backwards.
      float back = 1.0 - min(1.0, float(i) / ${JOINT.toFixed(1)});
      float k = smoothstep(0.0, 1.0, (uOrder * 1.4 - back) / 0.4);
      return mix(texelFetch(uPaths, ivec2(i, 0), 0).xyz, texelFetch(uPaths, ivec2(i, 1), 0).xyz, k);
    }
    vec3 outward() {
      int i = int(aAt.x + 0.5);
      vec3 along = normalize(spot(i + 1) - spot(i - 1) + vec3(0.0, 0.0, 1e-5));
      vec3 side = normalize(cross(along, vec3(0.0, 1.0, 0.0)) + vec3(1e-5, 0.0, 0.0));
      return cos(aAt.y) * side + sin(aAt.y) * cross(side, along);
    }`;
  const bend = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", shape)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = outward();")
      .replace("#include <begin_vertex>", `vec3 transformed = spot(int(aAt.x + 0.5)) + outward() * ${radius.toFixed(3)}; vAlong = aAt.x;`);
  };
  const material = mat(color, { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  material.onBeforeCompile = (shader) => {
    bend(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vAlong; uniform float uTime, uPulse, uShift;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float cycle = fract(vAlong / 62.0 - uTime * 0.7 - uShift);
        float glow = smoothstep(0.66, 0.97, cycle) * (1.0 - smoothstep(0.97, 1.0, cycle)) * uPulse;
        vec3 light = ${color === LIME ? "vec3(0.98, 1.0, 0.75)" : "vec3(0.3, 0.9, 0.05)"};
        diffuseColor.rgb = mix(diffuseColor.rgb, light, glow);
        totalEmissiveRadiance += light * glow * 0.9;`);
  };
  material.customProgramCacheKey = () => `strand${color === LIME}`;
  const shadow = new THREE.MeshDepthMaterial();
  shadow.onBeforeCompile = bend;
  shadow.customProgramCacheKey = () => "strand-shadow";

  const m = new THREE.Mesh(geometry, material);
  m.customDepthMaterial = shadow;
  m.frustumCulled = false;
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** A tangle of cables that leaves a machined comb in good order. The comb runs back through it and sorts it out. */
export function order(scene: THREE.Scene): Model {
  const rnd = random(23);
  const n = 8, gap = 0.42, R = 0.115;
  const colours = ["#1a1b1d", "#f3f1eb", LIME, "#1a1b1d", "#90939b", "#f3f1eb", "#1a1b1d", LIME];
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const progress = { value: 0 }, clock = { value: 0 }, pulse = { value: 0 };
  colours.forEach((color, i) => {
    const x = (i - (n - 1) / 2) * gap;
    const pts: THREE.Vector3[] = [];
    // Behind the comb: loops piled up, each cable resting on the ones below it
    for (let k = 0; k < 6; k++) {
      const a = rnd() * Math.PI * 2, r = 0.7 + rnd() * 1.35;
      pts.push(V(Math.cos(a) * r * 1.15, 0.13 + i * 0.2 + (k % 2) * 0.1, -3.1 + Math.sin(a) * r * 0.85));
    }
    pts.unshift(V((i - 3.5) * 1.5 + rnd(), 0.13, -16), V((i - 3.5) * 0.8, 0.13 + i * 0.06, -7.5));
    const front = [V(x, 0.46, -0.6), V(x, 0.45, 0), V(x, 0.45, 0.6), V(x, 0.16, 1.5), V(x, 0.125, 2.4), V(x, 0.125, 5), V(x, 0.125, 12)];
    /** The same number of points on each side of the comb, whichever path it takes. */
    const sample = (behind: THREE.Vector3[]) => {
      const fine = new THREE.CatmullRomCurve3([...behind, ...front], false, "centripetal").getSpacedPoints(2400);
      let cut = fine.length - 1;
      while (cut > 0 && fine[cut].z > -0.6) cut--;
      return Array.from({ length: N + 1 }, (_, k) => fine[Math.round(k <= JOINT ? (k / JOINT) * cut : cut + ((k - JOINT) / (N - JOINT)) * (fine.length - 1 - cut))]);
    };
    scene.add(strand(sample([...pts, V(x * 1.15, 0.5, -1.15)]), sample([V(x, 0.125, -16), V(x, 0.125, -8), V(x, 0.125, -2.4), V(x, 0.2, -1.5)]), R, color, progress, clock, pulse));
  });

  const comb = new THREE.Group();
  const W = n * gap + 0.3;
  const metal = metals.aluminium();
  comb.add(box(W, 0.3, 0.72, 0.05, metal, [0, 0.16, 0]), box(W, 0.16, 0.72, 0.05, metal, [0, 0.84, 0]));
  for (let i = 0; i <= n; i++) comb.add(box(0.15, 0.62, 0.72, 0.04, metal, [(i - n / 2) * gap, 0.5, 0]));
  for (const x of [-1, 1]) comb.add(cyl(0.09, 0.09, 0.05, metals.dark(), [x * (W / 2 - 0.16), 0.935, 0]));
  scene.add(comb);

  let nudge = 0;
  return {
    view: { from: [3.1, 8.2, 8.4], at: [0, 0.2, -0.55], fov: 33 },
    pivot: [0.07, 0.72, 0.36],
    press: { at: [0, 0.6, 0], r: 1.35 },
    note: [0, 0.3, 2.6],
    runs: 3.4,
    update({ time, delta, mood, since, hover }) {
      const active = mood !== "waiting";
      const before = progress.value;
      const was = comb.position.z;
      progress.value = follow(progress.value, active ? part(since, 0.15, 2.5) : 0, active && since > 0.4 ? 14 : 7, delta);
      nudge = follow(nudge, hover, 9, delta);
      // Back at the start before the next doorway opens in it.
      comb.position.z = active ? -4.6 * part(since, 0.1, 1.7) * (1 - part(since, 1.9, 3.3)) : -0.14 * nudge;
      clock.value = time;
      pulse.value = follow(pulse.value, active && since > 2.4 ? 1 : 0, 4, delta);
      return Math.abs(progress.value - before) > 0.0003 || Math.abs(comb.position.z - was) > 0.0005;
    },
  };
}
