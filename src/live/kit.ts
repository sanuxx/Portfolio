import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Mood } from "./words";

/* Building blocks for live scenes. The same shapes and materials as tools/illustrations/kit.js,
   which renders the still pictures, tuned here for real-time drawing. */
export type Triple = [number, number, number];

/** Lacquered surfaces need the richer material. Everything else looks the same with the lighter one. */
export const mat = (color: string, o: THREE.MeshPhysicalMaterialParameters = {}) => {
  const all = { color, roughness: 0.5, metalness: 0, ...o };
  return o.clearcoat ? new THREE.MeshPhysicalMaterial(all) : new THREE.MeshStandardMaterial(all);
};
/** Tinted glass without real refraction, which would draw the whole scene twice. */
export const glass = (color: string, opacity: number) => mat(color, { roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity, envMapIntensity: 1.3, depthWrite: false });
export const metals = {
  aluminium: () => mat("#c9cbce", { metalness: 1, roughness: 0.3 }),
  dark: () => mat("#2b2c2f", { metalness: 0.9, roughness: 0.38 }),
  chrome: () => mat("#e8e9eb", { metalness: 1, roughness: 0.09 }),
  brass: () => mat("#d6a84e", { metalness: 1, roughness: 0.24 }),
  steel: () => mat("#a9abaf", { metalness: 1, roughness: 0.22 }),
};

export function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, position: Triple = [0, 0, 0], rotation: Triple = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...position);
  m.rotation.set(...rotation);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
export const box = (w: number, h: number, d: number, r: number, material: THREE.Material, position?: Triple, rotation?: Triple) =>
  mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), material, position, rotation);
export const cyl = (r1: number, r2: number, h: number, material: THREE.Material, position?: Triple, rotation?: Triple) =>
  mesh(new THREE.CylinderGeometry(r1, r2, h, 40), material, position, rotation);
export const lathe = (points: number[][], material: THREE.Material, position?: Triple, rotation?: Triple) =>
  mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 112), material, position, rotation);

/** A cable that light can travel along. */
export function cable(points: Triple[], radius: number, color: string, segments = 220, glow = "#80f210") {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  const light = {
    /** Moves the pulses along */
    uFlow: { value: 0 },
    /** Strength of the pulses */
    uPulse: { value: 0 },
    /** How much of the cable glows, 0 to 1 from its start */
    uFill: { value: 0 },
    uLength: { value: curve.getLength() },
    uGlow: { value: new THREE.Color(glow) },
  };
  const material = mat(color, { roughness: 0.55 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vAlong;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlong = uv.x;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vAlong; uniform float uFlow, uPulse, uFill, uLength; uniform vec3 uGlow;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float cycle = fract(vAlong * uLength / 5.0 - uFlow);
        float pulse = smoothstep(0.62, 0.97, cycle) * (1.0 - smoothstep(0.97, 1.0, cycle)) * uPulse;
        float fill = (1.0 - smoothstep(uFill - 0.03, uFill, vAlong)) * step(0.001, uFill);
        float glow = min(1.0, pulse + fill * 0.1);
        diffuseColor.rgb = mix(diffuseColor.rgb, uGlow, glow);
        totalEmissiveRadiance += uGlow * (pulse * 1.4 + fill * 0.08);`);
  };
  material.customProgramCacheKey = () => "cable";
  return { mesh: mesh(new THREE.TubeGeometry(curve, segments, radius, 14), material), light };
}

/** A photo studio for reflections: softboxes above, the coloured floor below. */
export function studio(floor: string) {
  const w = 512, h = 256;
  const data = new Float32Array(w * h * 4);
  const ground = new THREE.Color(floor);
  // centre u, centre v, half width, half height, brightness
  const lamps = [[0.4, 0.7, 0.075, 0.13, 13], [0.86, 0.64, 0.02, 0.2, 9], [0.62, 0.9, 0.16, 0.05, 7]];
  const soft = (d: number, half: number) => 1 - THREE.MathUtils.smoothstep(Math.abs(d), half * 0.8, half);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h;
    // A darker band above the horizon gives polished metal its contrast.
    let l = 0.42 + 0.3 * v - 0.3 * soft(v - 0.57, 0.06);
    for (const [cu, cv, hw, hh, b] of lamps) l += b * soft(u - cu, hw) * soft(v - cv, hh);
    const k = 1 - THREE.MathUtils.smoothstep(v, 0.44, 0.52);
    // Brighter towards the horizon, like a lit studio floor.
    const lit = 1.05 + 0.75 * THREE.MathUtils.smoothstep(v, 0.12, 0.46);
    const mix = (c: number) => l * (1 - k) + (c * 0.72 + 0.28) * lit * k;
    data.set([mix(ground.r), mix(ground.g), mix(ground.b), 1], (y * w + x) * 4);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Soft darkness where a box stands on the floor. */
export function contact(width: number, depth: number, color: string) {
  const reach = 1.6;
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uSize: { value: new THREE.Vector2(width / 2, depth / 2) }, uColor: { value: new THREE.Color(color) } },
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vAt; uniform vec2 uSize; uniform vec3 uColor;
      void main() {
        vec2 q = abs(vAt) - uSize + 0.3;
        float d = length(max(q, 0.0)) - 0.3;
        gl_FragColor = vec4(uColor, 0.5 * exp(-max(d, 0.0) * 4.2) * smoothstep(${reach.toFixed(1)}, 0.6, d));
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width + reach * 2, depth + reach * 2), material);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  return m;
}

/** Goes smoothly from 0 to 1 while t moves from a to b. */
export const part = (t: number, a: number, b: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** Moves a value towards its target at the same pace on any screen. */
export const follow = (value: number, target: number, speed: number, delta: number) => value + (target - value) * (1 - Math.exp(-delta * speed));

/** Repeatable random numbers. */
export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const extrude = (shape: THREE.Shape, depth: number, bevel = 0.04) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 28 });

export function picture(w: number, h: number, draw: (c: OffscreenCanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = new OffscreenCanvas(w, h); // Works away from the page, where there is no document.
  draw(canvas.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;

  t.anisotropy = 8;
  return t;
}

/** Many copies of one shape, drawn in one go. */
export function copies(geometry: THREE.BufferGeometry, material: THREE.Material, places: THREE.Matrix4[]) {
  const m = new THREE.InstancedMesh(geometry, material, places.length);
  places.forEach((p, i) => m.setMatrixAt(i, p));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** What the engine needs from a scene. */
export type Model = {
  /** The still picture's camera, so both versions line up exactly. */
  view: { from: Triple; at: Triple; fov: number };
  /** The camera turns around the doorway, which keeps it in place. */
  pivot: Triple;
  /** The part to press: its centre and radius */
  press: { at: Triple; r: number };
  /** Where the label stands */
  note: Triple;
  /** Strength of the shadow on the floor */
  shade?: number;
  /** Seconds from the press until it is done */
  runs: number;
  begin?: () => void;
  reset?: () => void;
  /** Returns true if something that casts a shadow has moved. */
  update: (at: { time: number; delta: number; mood: Mood; since: number; held: number; hover: number }) => boolean;
};
