import type { Beat } from "@/content/spark";
import { clamp, ramp } from "./ease";
import { PIECES, PIVOT, RAINBOW, type ShapeName, shapeOf, WINDOW } from "./sparkShapes";

/* One light, moving along one line. When it is fast, its trail closes and a thing appears.
   When it is slow, there is only the light. */

const VERTEX = `#version 300 es
in vec2 corner; in vec3 a0, n0, a1, b0, m0, b1;
uniform vec2 size; uniform vec3 centre; uniform float turn, tilt, blend, head, tau, pieces, time, broken, hurt, voice, dense, spot, swing, sea, prism; uniform vec3 at; uniform vec2 pane;
out float side; out float bright; out float wide; out float tint;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec3 shape(vec3 p) {
  if (swing != 0.) { float c = cos(swing), s = sin(swing), y = p.y - ${PIVOT.toFixed(1)}; p.xy = vec2(c * p.x - s * y, s * p.x + c * y + ${PIVOT.toFixed(1)}); }
  if (sea > 0.) p.y += sea * (.13 * sin(p.x * 1.9 + p.z * 1.2 + time * .8) + .07 * sin(p.z * 4.6 - p.x * .8 + time * 1.25) + .03 * sin(p.x * 5.3 + p.z * 3. - time * 1.7));
  if (voice > 0.) {
    float r = length(p.xz), a = atan(p.x, p.z), calm = sin(r * 13. - time * 3.2) * .075 * smoothstep(0., .3, r) * (1.25 - r * .7);
    float sharp = (abs(fract(a * 9.55 + r * 2.) - .5) * 2. - .4) * (.4 + .6 * sin(r * 21. - time * 9.)) * .36 * smoothstep(.1, .5, r);
    p.y += mix(calm, sharp, hurt) * voice;
  }
  if (broken > 0.) {
    float cell = floor(atan(p.x, p.z) * 1.6 + p.y * 1.3) * 7. + floor(p.y * 3.4 + sin(atan(p.x, p.z) * 3.) * .5) * 31. + 3.;
    vec3 way = vec3(hash(cell) - .5, hash(cell + 1.) * .5, hash(cell + 2.) - .5) * 1.7;
    float t = broken * 1.15, c = cos(t * (hash(cell + 4.) - .5) * 5.), s = sin(t * (hash(cell + 4.) - .5) * 5.);
    vec3 mid = vec3(p.x * .8, floor(p.y * 3.4) / 3.4 + .15, p.z * .8), q = p - mid; q.xy = mat2(c, s, -s, c) * q.xy;
    p = mix(p, mid + q, step(.001, broken)) + way * t; p.y = max(p.y - 1.9 * t * t, -.95 + hash(cell + 5.) * .1);
  }
  return p;
}
vec3 view(vec3 p) {
  float c = cos(turn), s = sin(turn); p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  c = cos(tilt); s = sin(tilt); p = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
  return p;
}
vec2 flat_(vec3 p) { return centre.xy + p.xy * vec2(1., -1.) * centre.z * 5.2 / (5.2 - p.z); }
void main() {
  vec2 q; float w = 1.; tint = -1.;
  if (pane.x > 0.) { vec2 c = (corner * 2. - 1.) * 6.; vec3 p = view(at + vec3(c * pane, 0.)); q = flat_(p); w = 1. - p.z / 5.2; side = c.x; wide = c.y; bright = -2.; }
  else if (spot > 0.) { q = flat_(view(shape(at))) + (corner * 2. - 1.) * spot; side = corner.x * 2. - 1.; wide = corner.y * 2. - 1.; bright = -1.; }
  else {
    if (prism > 0.) { vec3 o = mix(a0, b0, blend); if (abs(o.z - ${RAINBOW.z.toFixed(2)}) < .04) tint = clamp((${RAINBOW.outer.toFixed(2)} - length(vec2(o.x, o.y - ${RAINBOW.y.toFixed(2)}))) / ${(RAINBOW.outer - RAINBOW.inner).toFixed(2)}, 0., 1.); }
    vec3 p0 = view(shape(mix(a0, b0, blend))), p1 = view(shape(mix(a1, b1, blend))), n = view(mix(n0, m0, blend));
    vec2 f0 = flat_(p0), f1 = flat_(p1), d = f1 - f0; float l = length(d); d = l > .001 ? d / l : vec2(1., 0.);
    float half_ = 7. * dense; q = mix(f0, f1, corner.x) + vec2(-d.y, d.x) * (corner.y * 2. - 1.) * half_;
    side = (corner.y * 2. - 1.) * 7.; wide = 1.;
    float s = (float(gl_InstanceID) + corner.x) / pieces, back = head - s; back -= floor(back);
    float face = length(n) > .05 ? smoothstep(-.35, .75, n.z) * .92 + .08 : .75;
    bright = exp(-back / tau) * mix(face, 1., exp(-back * 60.)) * (1. + 2.5 * exp(-back * 130.));
    if (l > 26. * dense) bright = 0.; // Leaps, and pieces torn apart by the fall
  }
  gl_Position = vec4((q / size * vec2(2., -2.) + vec2(-1., 1.)) * w, 0., w);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in float side; in float bright; in float wide; in float tint; uniform float hurt, dawn, glow, prism; out vec4 colour;
void main() {
  vec3 warm = mix(mix(vec3(1., .80, .50), vec3(1., .88, .68), dawn), vec3(1., .26, .13), hurt * .85); float k;
  if (tint >= 0.) warm = mix(warm, clamp(abs(mod(tint * 4.7 + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.) * 1.5 + .2, prism);
  if (bright < -1.5) { // The lit window: four panes, and the light it gives to the dark
    vec2 p = abs(vec2(side, wide)), o = max(p - 1., 0.); float bars = smoothstep(.03, .09, min(p.x, p.y)), inside = smoothstep(1., .93, max(p.x, p.y)) * bars;
    k = (inside * .85 + exp(-dot(o, o) * .9) * .2 + exp(-length(o) * .8) * .2 * smoothstep(5., 2., length(o))) * glow;
  }
  else if (bright < 0.) { float r = side * side + wide * wide; k = (exp(-r * 5.) * .5 + exp(-r * 60.) * 1.4 + .012 / (r + .012) * .7) * smoothstep(1., .4, r) * glow; warm = mix(warm, vec3(1., .97, .9), exp(-r * 50.)); }
  else k = (exp(-side * side * 1.1) * .62 + exp(-side * side * .09) * .085) * bright;
  vec3 c = warm * k; colour = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0., 1.));
}`;

// How each shape is held: turned, tilted, size
const POSE: Record<ShapeName, [number, number, number]> = { dot: [0, 0, 1], book: [-0.42, 0.66, 0.92], pineapple: [0.3, 0.12, 0.8], cup: [0.35, 0.38, 1.08], voice: [0, 0.72, 0.98], person: [0.98, 0.05, 0.92], pendulum: [0.2, 0.05, 0.95], wander: [0, 0.1, 1.05], home: [-0.42, 0.13, 0.86], sea: [0, 0.24, 1.1], rainbow: [0, 0.1, 1.08], world: [0, 0.2, 1.12] };

/** One breath, in seconds */
export const BREATH = { in: 4, out: 6 };

/** `breath` is when the visitor began to breathe, in the page's own milliseconds */
export function mount(root: HTMLElement, beats: Beat[], film: { at: number; held: boolean; breath: number }) {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(program)); return null; }
  gl.useProgram(program);
  const u = Object.fromEntries(["size", "centre", "turn", "tilt", "blend", "head", "tau", "pieces", "time", "broken", "hurt", "voice", "dense", "spot", "swing", "sea", "prism", "pane", "at", "dawn", "glow"].map((n) => [n, gl.getUniformLocation(program, n)]));
  const corner = gl.getAttribLocation(program, "corner");
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(corner); gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const lines = new Map<ShapeName, { data: Float32Array; buffer: WebGLBuffer }>();
  const line = (name: ShapeName) => {
    let l = lines.get(name);
    if (!l) {
      l = { data: shapeOf(name), buffer: gl.createBuffer() };
      gl.bindBuffer(gl.ARRAY_BUFFER, l.buffer); gl.bufferData(gl.ARRAY_BUFFER, l.data, gl.STATIC_DRAW);
      lines.set(name, l);
    }
    return l;
  };
  beats.forEach((b) => line(b.shape));
  let bound = "";
  const bind = (one: ShapeName, two: ShapeName) => {
    if (bound === one + two) return;
    bound = one + two;
    for (const [name, names] of [[one, ["a0", "n0", "a1"]], [two, ["b0", "m0", "b1"]]] as const) {
      gl.bindBuffer(gl.ARRAY_BUFFER, line(name).buffer);
      names.forEach((n, i) => { const at = gl.getAttribLocation(program, n); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 24, i * 12); gl.vertexAttribDivisor(at, 1); });
    }
  };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  root.append(canvas);

  let frame = 0, before = 0, time = 0, head = 0, held = 0, at = film.at, density = Math.min(devicePixelRatio, 2), slow = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; } };
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const gap = now - before, dt = Math.min(gap / 1000, 0.05);
    before = now; time += dt;
    if (gap < 200) slow = Math.max(0, slow + (gap > 21 ? 1 : -0.4));
    if (slow > 24 && density > 0.7) { density *= 0.85; slow = 0; }
    const w = canvas.clientWidth, h = canvas.clientHeight, W = Math.round(w * density), H = Math.round(h * density);
    if (!W || !H) return;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    at += (film.at - at) * (1 - Math.exp(-dt * 7));
    held += ((film.held ? 1 : 0) - held) * (1 - Math.exp(-dt * (film.held ? 3.5 : 2)));
    mouse.sx += (mouse.x - mouse.sx) * dt * 2.5; mouse.sy += (mouse.y - mouse.sy) * dt * 2.5;
    // The page opens on the spark alone, so the first beat is one step after the start
    const all: Beat[] = beats, i = Math.min(all.length - 1, Math.floor(at)), f = clamp(at - i), one: Beat = i === 0 ? { shape: "dot", speed: 0.1 } : all[i - 1], two = all[Math.min(all.length - 1, i)];
    const same = one.shape === two.shape, m = ramp(f, 0.22, 0.78), mix = (a = 0, b = 0) => a + (b - a) * m;
    // Between two shapes there is only the light
    let speed = mix(one.speed, two.speed) * (same ? 1 : 1 - 0.95 * Math.pow(4 * m * (1 - m), 0.6));
    speed = Math.max(0.02, speed * (1 - held * 0.9));
    head = (head + dt * (0.035 + 1.5 * speed * speed)) % 1;
    const broken = same ? mix(one.broken, two.broken) : m < 0.5 ? one.broken ?? 0 : two.broken ?? 0;
    const voice = one.shape === "voice" || two.shape === "voice" ? mix(one.shape === "voice" ? 1 : 0, two.shape === "voice" ? 1 : 0) : 0;
    const [p, q] = [POSE[one.shape], POSE[two.shape]], tall = w / h < 0.8, sway = Math.sin(time * 0.22) * 0.13;
    const size = (tall ? Math.min(w * 0.365, h * 0.26) : Math.min(w * 0.25, h * 0.29)) * mix(p[2], q[2]);
    const t = (now - film.breath) / 1000, breath = film.breath && t < BREATH.in + BREATH.out ? ramp(t, 0, BREATH.in) * (1 - ramp(t, BREATH.in, BREATH.in + BREATH.out)) : 0;
    const is = (name: ShapeName) => mix(one.shape === name ? 1 : 0, two.shape === name ? 1 : 0), lit = is("home");
    bind(one.shape, two.shape);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.size, W, H); gl.uniform3f(u.centre, W / 2, H * (tall ? 0.35 : 0.39), size * density * (1 + 0.05 * breath));
    gl.uniform1f(u.turn, mix(p[0], q[0]) + sway + mouse.sx * 0.5); gl.uniform1f(u.tilt, mix(p[1], q[1]) + mouse.sy * 0.2);
    gl.uniform1f(u.blend, m); gl.uniform1f(u.head, head); gl.uniform1f(u.tau, 0.004 + 1.9 * Math.pow(speed, 2.4)); gl.uniform1f(u.pieces, PIECES);
    gl.uniform1f(u.time, time); gl.uniform1f(u.broken, broken); gl.uniform1f(u.hurt, mix(one.hurt, two.hurt)); gl.uniform1f(u.voice, voice); gl.uniform1f(u.dawn, mix(one.dawn, two.dawn));
    gl.uniform1f(u.dense, density); gl.uniform1f(u.spot, 0); gl.uniform2f(u.pane, 0, 0); gl.uniform1f(u.sea, is("sea")); gl.uniform1f(u.prism, is("rainbow")); gl.uniform1f(u.swing, mix(one.swing, two.swing) * 0.6 * Math.sin(time * 2.1));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, PIECES);
    // The light itself
    const [A, B] = [line(one.shape).data, line(two.shape).data], k = Math.min(PIECES, Math.round(head * PIECES)) * 6, point = (c: number) => A[k + c] + (B[k + c] - A[k + c]) * m;
    gl.uniform3f(u.at, point(0), point(1), point(2)); gl.uniform1f(u.spot, Math.min(w, h) * 0.13 * density * (1 + 0.06 * Math.sin(time * 2.1)));
    gl.uniform1f(u.glow, 1 - 0.72 * ramp(speed, 0.2, 0.9));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    if (lit > 0) {
      gl.uniform3f(u.at, ...WINDOW.at); gl.uniform2f(u.pane, ...WINDOW.size); gl.uniform1f(u.glow, lit * lit * (0.42 + 0.95 * breath));
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    }
  };
  const watch = new IntersectionObserver((e) => { cancelAnimationFrame(frame); if (e.at(-1)!.isIntersecting) { before = performance.now(); frame = requestAnimationFrame(loop); } });
  watch.observe(root);
  addEventListener("pointermove", move, { passive: true });
  return () => {
    cancelAnimationFrame(frame); watch.disconnect(); removeEventListener("pointermove", move);
    gl.getExtension("WEBGL_lose_context")?.loseContext(); canvas.remove();
  };
}
