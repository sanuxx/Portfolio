"use client";
import { Canvas, invalidate, type RootState, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Profile } from "@/content/types";
import { ramp } from "@/lib/ease";
import { field } from "@/lib/field";
import { randomFrom } from "@/lib/random";
import { Orbit } from "./Orbit";

/* A loose cloud of particles that gathers into a neural network, with
   signals travelling along its connections. */

const vertex = /* glsl */ `
  attribute vec3 aStart;    // the particle travels from aStart to aEnd
  attribute vec3 aEnd;
  attribute vec2 aFlow;     // starting point and speed along that line
  attribute vec3 aJitter;
  attribute vec3 aWave, aCube, aLayers, aBulb; // the other shapes
  attribute vec3 aSteps;    // x, y, and how far along the process
  attribute vec4 aGear;     // which gear, radius, angle, depth
  attribute float aRand;
  uniform float uTime, uShape, uOrder, uFormation, uDpr, uAspect, uPush;
  uniform vec2 uPointer;
  varying float vRand;

  void main() {
    vRand = aRand;
    float delay = aRand * 0.4;
    float formed = smoothstep(delay, delay + 0.6, uFormation);
    vec3 net = mix(aStart, aEnd, fract(aFlow.x + uTime * aFlow.y)) + aJitter;
    vec3 wave = aWave;
    wave.y += sin(wave.x * 1.7 + uTime * 0.9) * 0.34 + sin(wave.z * 2.1 - uTime * 0.7 + wave.x) * 0.24;
    float late = aRand * 0.45;
    net = mix(net, wave, smoothstep(late, late + 0.55, uShape));
    net = mix(net, aCube, smoothstep(late, late + 0.55, uShape - 1.0));
    net = mix(net, aLayers, smoothstep(late, late + 0.55, uShape - 2.0));
    // One thread, tangled at first, that straightens out from its beginning to its end
    float s = aSteps.z;
    vec3 tangle = vec3(sin(s * 41.0 + 1.0 + uTime * 0.15) * 1.25 + sin(s * 17.0) * 0.6, sin(s * 53.0 + 0.5) * 0.95 + sin(s * 23.0 - uTime * 0.12) * 0.5, sin(s * 31.0) * 0.7);
    vec3 steps = mix(tangle, vec3(aSteps.xy, 0.0), smoothstep(s * 0.6, s * 0.6 + 0.4, uOrder)) + aJitter * 0.35;
    net = mix(net, steps, smoothstep(late, late + 0.55, uShape - 3.0));
    net = mix(net, aBulb, smoothstep(late, late + 0.55, uShape - 4.0));
    // The small gear turns the other way, and faster, so that the teeth meet.
    float turn = aGear.x < 0.5 ? aGear.z + uTime * 0.22 : aGear.z - uTime * 0.33;
    vec3 gear = vec3((aGear.x < 0.5 ? vec2(-0.72, -0.35) : vec2(1.17, 0.78)) + vec2(cos(turn), sin(turn)) * aGear.y, aGear.w);
    net = mix(net, gear, smoothstep(late, late + 0.55, uShape - 5.0));
    vec4 mv = modelViewMatrix * vec4(mix(position, net, formed), 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 away = (clip.xy / clip.w - uPointer) * vec2(uAspect, 1.0);
    float dist = length(away) + 0.0001;
    clip.xy += (away / dist) * smoothstep(0.34, 0.0, dist) * uPush * 0.07 * vec2(1.0 / uAspect, 1.0) * clip.w;
    gl_Position = clip;
    gl_PointSize = uDpr * mix(1.5, 3.4, aRand * aRand) * (10.0 / -mv.z);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColor, uColorAlt;
  uniform float uFormation;
  varying float vRand;
  void main() {
    float edge = 1.0 - smoothstep(0.38, 0.5, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(mix(uColor, uColorAlt, step(0.8, vRand)), edge * min(uFormation * 2.0, 1.0) * mix(0.6, 1.0, vRand));
    #include <colorspace_fragment>
  }
`;

function buildGeometry(count: number) {
  const rnd = randomFrom(7);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

  const layers = [4, 7, 9, 7, 3].map((n, l) =>
    Array.from({ length: n }, (_, i) => new THREE.Vector3(
      (l - 2) * 1.12,
      (i - (n - 1) / 2) * (3.7 / 9) * (n < 5 ? 1.35 : 1.05),
      Math.sin(i * 2.4 + l) * 0.55,
    )),
  );
  const nodes = layers.flat();
  const edges: [THREE.Vector3, THREE.Vector3][] = [];
  layers.slice(0, -1).forEach((layer, l) =>
    layer.forEach((a) => layers[l + 1].forEach((b) => {
      if (rnd() < 0.5) edges.push([a, b]);
    })),
  );

  const cloud = new Float32Array(count * 3);
  const start = new Float32Array(count * 3);
  const end = new Float32Array(count * 3);
  const flow = new Float32Array(count * 2);
  const jitter = new Float32Array(count * 3);
  const rand = new Float32Array(count);
  const wave = new Float32Array(count * 3);
  const cube = new Float32Array(count * 3);
  const slabs = new Float32Array(count * 3);

  const bulb = new Float32Array(count * 3);
  const steps = new Float32Array(count * 3);
  const gears = new Float32Array(count * 4);
  // Its own numbers, so the earlier shapes stay exactly as they were.
  const pick = randomFrom(23);
  // Six steps in two rows. The third is a decision, drawn as a diamond.
  const stops = [[-1.6, 0.85], [0, 0.85], [1.6, 0.85], [1.6, -0.85], [0, -0.85], [-1.6, -0.85]];
  const around = (k: number, u: number) => {
    const [w, h] = [0.5, k === 2 ? 0.5 : 0.33];
    const corners = k === 2 ? [[-w, 0], [0, h], [w, 0], [0, -h], [-w, 0]] : [[-w, -h], [-w, h], [w, h], [w, -h], [-w, -h]];
    const side = Math.min(3, Math.floor(u * 4));
    const f = u * 4 - side;
    return corners[side].map((c, axis) => stops[k][axis] + c + (corners[side + 1][axis] - c) * f);
  };
  // Two gears, 12 and 8 teeth, of the same tooth size
  const gear = (which: number) => {
    const teeth = which ? 8 : 12, size = which ? 0.8 : 1.2;
    const kind = pick();
    let a = pick() * Math.PI * 2, r = size * (0.3 + (pick() - 0.5) * 0.03);
    if (kind < 0.62) {
      const wave = Math.cos(a * teeth);
      r = size + Math.max(-1, Math.min(1, wave * 3.2)) * 0.11;
    } else if (kind < 0.84) {
      a = (Math.floor(pick() * 5) / 5) * Math.PI * 2;
      r = size * (0.32 + pick() * 0.55);
    }
    return [which, r, a + (which ? Math.PI / 8 : 0), (pick() < 0.5 ? -0.16 : 0.16) + (pick() - 0.5) * 0.02];
  };

  for (let i = 0; i < count; i++) {
    const part = pick(), k = Math.floor(pick() * 6), along = pick();
    if (part < 0.66 || k === 5) steps.set([...around(k, along), (k + along * 0.6) / 6], i * 3);
    else {
      const down = k === 2; // The process turns the corner after the decision.
      const [ax, ay] = stops[k], [bx, by] = stops[k + 1];
      const from = down ? ay - 0.5 : ax + Math.sign(bx - ax) * 0.5;
      const to = down ? by + 0.33 : bx - Math.sign(bx - ax) * 0.5;
      const spot = from + (to - from) * along;
      steps.set([down ? ax : spot, down ? spot : ay, (k + 0.6 + along * 0.4) / 6], i * 3);
    }
    // Light bulb: glass, a glowing coil and the screw base
    const piece = pick(), t = pick(), spin = pick() * Math.PI * 2;
    if (piece < 0.6) {
      const y = -1.05 + t * 2.75; // From the neck to the top
      const r = y > 0.1 ? Math.sqrt(Math.max(0, 1.22 - ((y - 0.6) / 1.1) ** 2 * 1.22)) : 0.5 + 0.49 * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, (y + 1.05) / 1.15)));
      bulb.set([Math.cos(spin) * r, y, Math.sin(spin) * r], i * 3);
    } else if (piece < 0.78) {
      const x = (t - 0.5) * 1.0;
      if (pick() < 0.6) bulb.set([x, 0.55 + Math.sin(t * Math.PI * 10) * 0.13, Math.cos(t * Math.PI * 10) * 0.13], i * 3);
      else bulb.set([(pick() < 0.5 ? -1 : 1) * (0.18 + t * 0.32), -1.0 + t * 1.55, 0], i * 3);
    } else {
      const ring = Math.floor(t * 4);
      bulb.set([Math.cos(spin) * (0.5 - ring * 0.045), -1.18 - ring * 0.17 + Math.sin(spin) * 0.02, Math.sin(spin) * (0.5 - ring * 0.045)], i * 3);
    }
    gears.set(gear(pick() < 0.6 ? 0 : 1), i * 4);
    rand[i] = rnd();
    wave.set([(rnd() - 0.5) * 4.8, 0, (rnd() - 0.5) * 4], i * 3);
    // Cube: mostly edges, in three nested sizes, like a model being refined
    const size = [0.62, 1.08, 1.6][Math.floor(rnd() * 3)];
    const edge = [(rnd() * 2 - 1) * size, rnd() < 0.5 ? size : -size, rnd() < 0.5 ? size : -size];
    const turn = Math.floor(rnd() * 3);
    cube.set([edge[turn], edge[(turn + 1) % 3], edge[(turn + 2) % 3]].map((n) => n + gauss() * 0.015), i * 3);
    // Layers: three separate floors with a clear outline, joined by columns
    const y = (Math.floor(rnd() * 3) - 1) * 1.35;
    const kind = rnd();
    const u = (rnd() - 0.5) * 3.6;
    const v = (rnd() - 0.5) * 2.6;
    if (kind < 0.42) slabs.set(rnd() < 0.58 ? [u, y, rnd() < 0.5 ? 1.3 : -1.3] : [rnd() < 0.5 ? 1.8 : -1.8, y, v], i * 3);
    else if (kind < 0.82) slabs.set(rnd() < 0.5 ? [(Math.round(rnd() * 4) / 4 - 0.5) * 3.6, y, v] : [u, y, (Math.round(rnd() * 3) / 3 - 0.5) * 2.6], i * 3);
    else slabs.set([rnd() < 0.5 ? 0.9 : -0.9, (rnd() - 0.5) * 2.7, rnd() < 0.5 ? 0.43 : -0.43], i * 3);
    cloud.set([gauss() * 5, gauss() * 4, gauss() * 2], i * 3);
    if (rnd() < 0.36) {
      const n = nodes[Math.floor(rnd() * nodes.length)];
      n.toArray(start, i * 3);
      n.toArray(end, i * 3);
      const u = rnd() * Math.PI * 2;
      const v = Math.acos(2 * rnd() - 1);
      const s = 0.085;
      jitter.set([s * Math.sin(v) * Math.cos(u), s * Math.sin(v) * Math.sin(u), s * Math.cos(v)], i * 3);
    } else {
      const [a, b] = edges[Math.floor(rnd() * edges.length)];
      a.toArray(start, i * 3);
      b.toArray(end, i * 3);
      flow.set([rnd(), 0.02 + rnd() * 0.05], i * 2);
      jitter.set([gauss() * 0.02, gauss() * 0.02, gauss() * 0.02], i * 3);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(cloud, 3));
  g.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
  g.setAttribute("aEnd", new THREE.BufferAttribute(end, 3));
  g.setAttribute("aFlow", new THREE.BufferAttribute(flow, 2));
  g.setAttribute("aJitter", new THREE.BufferAttribute(jitter, 3));
  g.setAttribute("aWave", new THREE.BufferAttribute(wave, 3));
  g.setAttribute("aCube", new THREE.BufferAttribute(cube, 3));
  g.setAttribute("aLayers", new THREE.BufferAttribute(slabs, 3));
  g.setAttribute("aBulb", new THREE.BufferAttribute(bulb, 3));
  g.setAttribute("aSteps", new THREE.BufferAttribute(steps, 3));
  g.setAttribute("aGear", new THREE.BufferAttribute(gears, 4));
  g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
  return g;
}

/** The point between the eyes, measured from the centre of the portrait. */
const EYES = { x: (0.473 - 0.5) * 3.947, y: (0.5 - 0.3) * 3.2 };

/* x and y are fractions of half the screen, s is size. */
const wide = { hero: { y: -0.493, s: 1 }, network: { x: 0.5, y: -0.12, s: 0.86 }, areas: { x: 0.44, y: -0.04, s: 1 } };
const tall = { hero: { y: -0.665, s: 0.66 }, network: { x: 0, y: 0, s: 0.46 }, areas: { x: 0, y: 0.02, s: 0.5 } };
const tablet = { ...tall, hero: { y: -0.569, s: 0.85 }, network: { x: 0, y: -0.15, s: 0.75 }, areas: { x: 0, y: 0.02, s: 0.78 } };

function Scene({ still, count, facets }: { still: boolean; count: number; facets?: Profile["facets"] }) {
  const orbit = useRef<THREE.Group>(null);
  const points = useRef<THREE.Points>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, push: 0, active: false, moved: -99 });
  const { viewport, size, gl, scene, camera } = useThree();
  const geometry = useMemo(() => buildGeometry(count), [count]);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uShape: { value: 0 }, uOrder: { value: 0 }, uFormation: { value: 0 }, uDpr: { value: 1 }, uAspect: { value: 1 }, uPush: { value: 0 },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uColor: { value: new THREE.Color("#f3f1ea") }, uColorAlt: { value: new THREE.Color("#c9f03a") },
  }), []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  // Ready before it is first needed, so scrolling to it does not stutter.
  useEffect(() => void gl.compileAsync(points.current!, camera, scene), [gl, scene, camera]);

  useEffect(() => {
    if (still) {
      const redraw = () => invalidate();
      window.addEventListener("scroll", redraw, { passive: true });
      return () => window.removeEventListener("scroll", redraw);
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = 1 - (e.clientY / window.innerHeight) * 2;
      pointer.current.active = true;
      pointer.current.moved = performance.now() / 1000;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [still]);

  const drawn = useRef(true);
  /** Nothing to see means nothing to draw, after one last frame that clears the screen. */
  const paint = ({ gl, scene, camera }: RootState) => {
    const seen = Boolean(points.current?.visible || orbit.current?.visible);
    if (seen || drawn.current) gl.render(scene, camera);
    drawn.current = seen;
  };

  useFrame((state, rawDelta) => {
    const u = material.current!.uniforms;
    const delta = Math.min(rawDelta, 0.05);
    const ease = 1 - Math.exp(-delta * 6);
    const p = pointer.current;
    p.x += (p.tx - p.x) * ease;
    p.y += (p.ty - p.y) * ease;
    p.push += ((p.active ? 1 : 0) - p.push) * ease;

    // Still mode shows the finished network only, never the movement towards it.
    if (!still) u.uTime.value += delta;
    // The network also returns at the end of the page, so that always wins.
    const inAreas = !still && field.formation < 0.001 && field.areas > 0;
    u.uFormation.value = still ? Math.round(field.formation) : inAreas ? field.areas : field.formation;
    u.uShape.value = inAreas ? field.shape : 0;
    u.uOrder.value = field.order;
    u.uDpr.value = state.gl.getPixelRatio();
    u.uAspect.value = size.width / size.height;
    u.uPush.value = p.push;
    u.uPointer.value.set(p.x, p.y);
    const t = u.uTime.value;
    const place = size.width >= size.height ? wide : size.width < 600 ? tall : tablet;

    const network = points.current!;
    network.visible = u.uFormation.value > 0.01;
    const at = !facets ? { x: 0, y: 0, s: place.network.s * 1.35 } : inAreas ? place.areas : place.network;
    network.position.set((at.x * viewport.width) / 2, (at.y * viewport.height) / 2, 0);
    network.scale.setScalar(at.s);
    const tilt = inAreas ? Math.min(1, field.shape) : 0;
    // The process and what follows are read from the front, so the turning comes to rest.
    const facing = inAreas ? ramp(field.shape, 3, 3.8) : 0;
    const turned = ((0.75 + t * 0.06 + Math.PI) % (Math.PI * 2)) - Math.PI;
    network.rotation.set(tilt * 0.42 * (1 - facing * 0.75) - p.y * 0.1, -0.3 * (1 - facing) + Math.sin(t * 0.18) * 0.2 + p.x * 0.16 + tilt * turned * (1 - facing), 0);

    const hero = orbit.current;
    if (!hero) return paint(state);
    // The camera dives between the eyes, and the glass panels fly past it.
    const scrolled = window.scrollY / size.height;
    hero.visible = !hero.userData.preparing && (still ? scrolled < 1 : !field.covered);
    const dive = still ? 0 : ramp(field.dive, 0, 1);
    const zoom = Math.exp(dive * Math.log(5.6 / place.hero.s));
    const base = place.hero.s;
    const rest = (place.hero.y / 2 + (still ? scrolled : 0)) * viewport.height;
    // Keep the point between the eyes on a straight path to the screen centre.
    hero.position.x = EYES.x * base * (1 - dive) - EYES.x * base * zoom;
    hero.position.y = (rest + EYES.y * base) * (1 - dive) - EYES.y * base * zoom;
    hero.scale.setScalar(base * zoom);
    hero.userData.dive?.(ramp(field.dive, 0.12, 0.7), 1 - ramp(dive, 0.3, 0.55));
    hero.userData.turn?.(Math.sin(t * 0.35) * 0.1 + p.x * 0.16 + dive * 1.1, 0.08 - p.y * 0.05, p.x * 0.05);
    if (!still && hero.visible && field.dive < 0.15) {
      // The pointer wipes the portrait. When it rests, or on touch screens, a slow sweep hints at what is there.
      const idle = performance.now() / 1000 - p.moved > 5;
      const sweep = (t % 7) / 2.6;
      const x = idle ? (sweep * 2.6 - 1.3) * place.hero.s : (p.tx * viewport.width) / 2;
      const y = idle ? hero.position.y + (0.55 + Math.sin(sweep * 5) * 0.4) * place.hero.s : (p.ty * viewport.height) / 2;
      hero.userData.paint?.(x, y, t, delta);
    }
    paint(state);
  }, 1); // With a priority, this decides when to draw.

  return (
    <>
      {facets && <Orbit ref={orbit} facets={facets} />}
      <points ref={points} geometry={geometry} frustumCulled={false}>
        <shaderMaterial ref={material} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthTest={false} depthWrite={false} />
      </points>
    </>
  );
}

export default function ParticleField({ facets }: { facets?: Profile["facets"] }) {
  const [still] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [count] = useState(() => (window.innerWidth < 760 ? 6500 : 13000));
  return (
    <Canvas
      flat
      camera={{ position: [0, 0, 10], fov: 35 }}
      dpr={[1, 1.75]}
      frameloop={still ? "demand" : "always"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      style={{ pointerEvents: "none" }}
    >
      <Scene still={still} count={count} facets={facets} />
    </Canvas>
  );
}
