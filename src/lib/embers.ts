import { clamp, ramp } from "./ease";
import { EMBER, type Shape } from "./emberShapes";

/* Thousands of dots, in the white and lime of the home page, that leave one shape and find the next. Drawn with WebGL, without a library. */

const vertex = `#version 300 es
in vec4 fromPlace, fromMove, toPlace, toMove;
uniform float k, fromOpen, toOpen, t, grain;
uniform vec2 size, centre, turn, hand;
uniform float unit;
out vec4 colour;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float id = float(gl_VertexID), seed = hash(id + 1.0);
  float go = clamp(k * 1.6 - seed * 0.6, 0.0, 1.0);
  go = go * go * (3.0 - 2.0 * go);
  vec3 p = mix(fromPlace.xyz + fromMove.xyz * fromOpen, toPlace.xyz + toMove.xyz * toOpen, go);
  float bright = mix(fromPlace.w, toPlace.w, go), cool = mix(fromMove.w, toMove.w, go), loose = sin(3.14159 * go);
  // Between two shapes the dots are carried by the air.
  p += loose * vec3(sin(p.y * 2.3 + seed * 9.0 + t * 0.5), cos(p.x * 1.9 + seed * 7.0) + 0.35, sin(p.x * 2.7 + seed * 11.0)) * (0.25 + seed * 0.5);
  p += 0.008 * vec3(sin(t * 1.3 + seed * 60.0), cos(t * 1.1 + seed * 80.0), 0);
  float c = cos(turn.x), s = sin(turn.x);
  p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
  c = cos(turn.y); s = sin(turn.y);
  p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
  float near = 5.0 / (5.0 - p.z);
  vec2 at = centre + p.xy * unit * near;
  vec2 away = at - hand;
  float close = exp(-dot(away, away) / (unit * unit * 0.09));
  at += normalize(away + 1e-4) * close * unit * 0.07;
  gl_Position = vec4(at / size * 2.0 - 1.0, 0, 1);
  float size2 = hash(id + 5.0);
  gl_PointSize = grain * mix(1.5, 3.3, size2 * size2) * min(near, 1.35);
  // A few dots are lime everywhere. Where "cool" is high, most of them are.
  float lime = step(hash(id + 9.0), 0.1 + cool * 0.85);
  colour = vec4(mix(vec3(0.953, 0.945, 0.918), vec3(0.788, 0.941, 0.227), lime), min(1.0, 0.12 + bright));
}`;
const fragment = `#version 300 es
precision mediump float;
in vec4 colour;
out vec4 result;
void main() {
  float a = colour.a * (1.0 - smoothstep(0.38, 0.5, length(gl_PointCoord - 0.5)));
  result = vec4(colour.rgb * a, a);
}`;

type Options = {
  /** Where the shapes stand and how large they are, for a screen of this size */
  layout?: (w: number, h: number) => { x: number; y: number; unit: number };
  /** When a shape opens, counted from its own place */
  open?: [number, number];
  /** How quickly the dots follow */
  pace?: number;
};

/** place() says where the visitor is: 0 at the first shape, 1 at the second, and everything between. */
export function lightEmbers(canvas: HTMLCanvasElement, shapes: Shape[], place: () => number, { layout, open: [begin, end] = [-0.3, 0.12], pace = 7 }: Options = {}) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "Shader failed");
    gl.attachShader(program, s);
  }
  const slots = ["fromPlace", "fromMove", "toPlace", "toMove"];
  slots.forEach((name, i) => gl.bindAttribLocation(program, i, name));
  gl.linkProgram(program);
  const at = Object.fromEntries(["k", "fromOpen", "toOpen", "t", "grain", "size", "centre", "turn", "hand", "unit"].map((n) => [n, gl.getUniformLocation(program, n)]));
  const buffers = shapes.map((s) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, s, gl.STATIC_DRAW);
    return b;
  });
  const n = shapes[0].length / EMBER, calm = matchMedia("(prefers-reduced-motion: reduce)");
  let w = 0, h = 0, density = 1, id = 0, last = 0, t = 0, near = false, closed = false;
  let hand: { x: number; y: number } | null = null, now = -1;
  const turn = { x: 0, y: 0 };

  const draw = () => {
    if (!w || closed) return;
    const p = Math.min(shapes.length - 1, Math.max(0, now)), i = Math.min(shapes.length - 2, Math.floor(p)), f = shapes.length > 1 ? p - i : 0;
    const from = Math.max(0, i), to = Math.min(shapes.length - 1, from + 1);
    // Each shape opens while the visitor stays with it.
    const open = (shape: number) => (calm.matches ? 0.8 : ramp(p - shape, begin, end));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(program);
    [from, to].forEach((shape, side) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[shape]);
      for (const half of [0, 1]) {
        gl.enableVertexAttribArray(side * 2 + half);
        gl.vertexAttribPointer(side * 2 + half, 4, gl.FLOAT, false, EMBER * 4, half * 16);
      }
    });
    // On wide screens the shapes stand on the right of the words, on phones above them.
    const tall = h > w, usual = tall ? { x: w * 0.5, y: h * 0.4, unit: Math.min(w * 0.3, h * 0.2) } : { x: w * 0.64, y: h * 0.54, unit: Math.min(h * 0.3, w * 0.2) };
    const { unit, ...centre } = layout?.(w, h) ?? usual;
    gl.uniform1f(at.k, calm.matches ? Math.round(f) : clamp((f - 0.36) / 0.4));
    gl.uniform1f(at.fromOpen, open(from));
    gl.uniform1f(at.toOpen, open(to));
    gl.uniform1f(at.t, calm.matches ? 3 : t);
    gl.uniform1f(at.grain, density);
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform2f(at.centre, centre.x * density, (h - centre.y) * density);
    gl.uniform1f(at.unit, unit * density);
    gl.uniform2f(at.turn, turn.x, turn.y);
    gl.uniform2f(at.hand, (hand ? hand.x : -9999) * density, (hand ? h - hand.y : -9999) * density);
    gl.drawArrays(gl.POINTS, 0, n);
  };
  const loop = (time: number) => {
    const dt = Math.min(0.05, Math.max(0, time - last) / 1000);
    last = time;
    t += dt;
    const to = place();
    now = now < 0 ? to : now + (to - now) * (1 - Math.exp(-dt * pace));
    const x = Math.sin(t * 0.28) * 0.24 + (hand ? (hand.x / w - 0.5) * 0.7 : 0), y = 0.1 + Math.sin(t * 0.21) * 0.05 + (hand ? (hand.y / h - 0.5) * 0.35 : 0);
    turn.x += (x - turn.x) * (1 - Math.exp(-dt * 3));
    turn.y += (y - turn.y) * (1 - Math.exp(-dt * 3));
    draw();
    id = requestAnimationFrame(loop);
  };
  const still = () => {
    if (!near) return;
    now = place();
    turn.x = turn.y = 0.12;
    draw();
  };
  const start = () => {
    cancelAnimationFrame(id);
    if (!near || closed) return;
    if (calm.matches) return still();
    last = performance.now();
    id = requestAnimationFrame(loop);
  };
  const fit = () => {
    [w, h] = [canvas.clientWidth, canvas.clientHeight];
    density = Math.min(devicePixelRatio, 2);
    [canvas.width, canvas.height] = [Math.round(w * density), Math.round(h * density)];
    if (calm.matches) still();
    else draw();
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return; // A finger is scrolling
    const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    hand = x >= 0 && y >= 0 && x <= w && y <= h ? { x, y } : null;
  };
  const scroll = () => calm.matches && still();
  const lost = (e: Event) => {
    e.preventDefault();
    closed = true;
    cancelAnimationFrame(id);
  };
  const sight = new IntersectionObserver((entries) => {
    near = entries.at(-1)!.isIntersecting;
    start();
  });
  const resize = new ResizeObserver(fit);
  sight.observe(canvas);
  resize.observe(canvas);
  canvas.addEventListener("webglcontextlost", lost);
  calm.addEventListener("change", start);
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("scroll", scroll, { passive: true });
  return {
    change: (i: number, shape: Shape) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, shape);
    },
    /** Draws once more when nothing moves by itself */
    refresh: () => calm.matches && still(),
    close: () => {
      closed = true;
      cancelAnimationFrame(id);
      sight.disconnect();
      resize.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      calm.removeEventListener("change", start);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
      buffers.forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(program);
    },
  };
}
