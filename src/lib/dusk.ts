import { asset } from "./hosting";

/* The pictures behind Must Read. One photograph turns into the next through moving
   mist, small warm lights drift in front, and near the middle everything goes dark
   except for one light that breathes. */

const vertex = `#version 300 es
in vec2 at; out vec2 uv; void main() { uv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D one, two;
uniform vec2 screen, sizeOne, sizeTwo, look;
uniform float time, mixing, fromAge, toAge, hasOne, hasTwo, stars, ember, veil, side, warm;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
float mist(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }
vec3 photo(sampler2D t, vec2 size, float age, vec2 pull) {
  // Fills the screen, and moves closer very slowly
  vec2 k = vec2(min(1.0, (screen.x / screen.y) / (size.x / size.y)), min(1.0, (size.x / size.y) / (screen.x / screen.y)));
  vec2 p = (uv - 0.5) * k / (1.05 + age * 0.09) + 0.5 + look * 0.008 + pull;
  return pow(texture(t, clamp(p, 0.001, 0.999)).rgb, vec3(2.2));
}
void main() {
  vec2 p = (uv - 0.5) * vec2(screen.x / screen.y, 1.0);
  vec2 flow = vec2(time * 0.018, time * 0.006);
  float m = mist(p * 2.1 + flow + mist(p * 1.7 - flow) * 0.9);
  float edge = mixing * 1.5 - 0.25;
  float turned = smoothstep(edge + 0.22, edge - 0.22, m * 0.75 + (0.5 - uv.y) * 0.22 + 0.11);
  turned = mixing <= 0.0 ? 0.0 : mixing >= 1.0 ? 1.0 : turned;
  float between = turned * (1.0 - turned) * 4.0;
  vec2 pull = (vec2(m, mist(p * 2.0 + 9.0)) - 0.5) * between * 0.05;
  vec3 a = hasOne > 0.5 ? photo(one, sizeOne, fromAge, pull) : vec3(0.0), b = hasTwo > 0.5 ? photo(two, sizeTwo, toAge, pull) : vec3(0.0);
  vec3 c = mix(a, b, turned);
  float bright = dot(c, vec3(0.3, 0.6, 0.1));
  // Mist lies low and takes its light from the picture
  float low = smoothstep(0.62, 0.0, uv.y) * smoothstep(0.42, 0.8, mist(p * vec2(1.3, 2.6) + flow * 2.2));
  vec3 air = mix(textureLod(one, vec2(0.5, 0.62), 7.0).rgb * hasOne, textureLod(two, vec2(0.5, 0.62), 7.0).rgb * hasTwo, turned);
  air *= air;
  c = mix(c, air, low * 0.34 * veil) + between * air * 0.3;
  // Behind the words it is always a little darker
  vec2 words = (p + vec2(side * (screen.x > screen.y ? 0.42 : 0.0), side * (screen.x > screen.y ? 0.0 : 0.26))) * vec2(0.62, 1.4);
  c *= mix(1.0, 0.4, exp(-dot(words, words) * 2.2));
  // One warm light that breathes, like someone in the room
  float beat = 0.82 + 0.18 * sin(time * 1.15);
  vec2 q = p - vec2(0.0, -0.10) - look * 0.03;
  q *= mix(1.9, 1.15, smoothstep(0.5, 1.4, screen.x / screen.y));
  float glow = exp(-dot(q, q) * (5.5 - warm * 3.6) / beat) * 0.075 + exp(-dot(q, q) * 1.6) * 0.009;
  c += vec3(1.0, 0.42, 0.13) * glow * ember * (0.75 + 0.5 * m) * (1.0 + warm * 2.6);
  // Fireflies
  for (int i = 0; i < 26; i++) {
    float n = float(i), near = 0.4 + hash(vec2(n, 3.1));
    vec2 at = vec2(hash(vec2(n, 1.7)), hash(vec2(n, 8.3)));
    at.x += sin(time * (0.05 + near * 0.05) + n * 2.4) * 0.09 + look.x * 0.02 * near;
    at.y = fract(at.y * 0.9 + time * 0.006 * near + sin(time * 0.21 + n) * 0.03);
    vec2 d = (uv - at) * vec2(screen.x / screen.y, 1.0);
    float r = 0.0014 * near, life = pow(max(0.0, sin(time * (0.4 + near * 0.35) + n * 1.9)), 3.0);
    c += vec3(1.0, 0.72, 0.30) * life * (exp(-dot(d, d) / (r * r)) * 1.1 + 0.000022 * near / (dot(d, d) + 0.0004)) * (1.0 - stars * 0.8) * smoothstep(0.0, 0.12, at.y) * smoothstep(1.0, 0.8, at.y);
  }
  // Real stars twinkle a little
  c *= 1.0 + stars * smoothstep(0.10, 0.45, bright) * 0.28 * sin(time * 2.3 + hash(floor(uv * screen / 14.0)) * 6.28);
  c *= 1.0 - 0.55 * smoothstep(0.45, 1.15, length(p * vec2(0.8, 1.05)));
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  color = vec4(c + (hash(gl_FragCoord.xy + fract(time) * 71.0) - 0.5) * 0.035, 1.0);
}`;

type Picture = { texture: WebGLTexture; w: number; h: number; ready: boolean };
type Options = { film: { at: number; held: boolean }; photos: (string | null)[]; sides: boolean[]; onReady: () => void; onFail: () => void };

export function mount(host: HTMLElement, { film, photos, sides, onReady, onFail }: Options) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false })!;
  if (!gl) throw new Error("No 3D");
  const id = gl.createProgram()!;
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "Shader failed");
    gl.attachShader(id, s);
  }
  gl.linkProgram(id);
  gl.useProgram(id);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(id, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const places = new Map<string, WebGLUniformLocation | null>();
  const place = (name: string) => places.get(name) ?? places.set(name, gl.getUniformLocation(id, name)).get(name)!;
  const set = (name: string, ...v: number[]) => (v.length > 1 ? gl.uniform2f(place(name), v[0], v[1]) : gl.uniform1f(place(name), v[0]));
  gl.uniform1i(place("one"), 0);
  gl.uniform1i(place("two"), 1);
  host.append(canvas);

  let stopped = false, ready = false, frame = 0, seen = true, time = 0, before = 0, sharp = 1.5, slow = 0, counted = 0;
  const pictures = new Map<string, Picture>();
  const shape = host.clientWidth / host.clientHeight < 0.8 ? "m" : "w";
  /** Loads a picture once. The next ones start early, so none is missing when it is needed. */
  const need = (name: string | null) => {
    if (!name) return null;
    let p = pictures.get(name);
    if (p) return p;
    p = { texture: gl.createTexture()!, w: 16, h: 9, ready: false };
    pictures.set(name, p);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, p.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    fetch(asset(`/must-read/${name}-${shape}.webp`)).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => createImageBitmap(b, { imageOrientation: "flipY" })).then((image) => {
      if (stopped) return;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, p.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      Object.assign(p, { w: image.width, h: image.height, ready: true });
      image.close();
    }).catch(() => !stopped && onFail());
    return p;
  };

  const mouse = { x: 0, y: 0 }, look = { x: 0, y: 0 };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = 1 - (e.clientY / window.innerHeight) * 2;
  };
  window.addEventListener("pointermove", move, { passive: true });

  let now = film.at, warm = 0;
  const starry = (n: number) => photos[n] === "stars" || photos[n] === "milky";
  const draw = (stamp: number) => {
    frame = requestAnimationFrame(draw);
    const raw = before ? (stamp - before) / 1000 : 0.016, dt = Math.min(raw, 0.05);
    before = stamp;
    time += dt;
    now += (film.at - now) * (1 - Math.exp(-dt * 7));
    if (Math.abs(film.at - now) < 0.0005) now = film.at;
    look.x += (mouse.x - look.x) * (1 - Math.exp(-dt * 2));
    look.y += (mouse.y - look.y) * (1 - Math.exp(-dt * 2));
    const [w, h] = [host.clientWidth, host.clientHeight].map((n) => Math.round(n * Math.min(devicePixelRatio, sharp)));
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const i = Math.min(Math.floor(now), photos.length - 1), j = Math.min(i + 1, photos.length - 1), k = now - i;
    const one = need(photos[i]), two = need(photos[j]);
    if (ready) need(photos[Math.min(i + 2, photos.length - 1)]);
    [one, two].forEach((p, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, p?.texture ?? null);
    });
    const share = (test: (n: number) => boolean) => (test(i) ? 1 - k : 0) + (test(j) ? k : 0);
    set("screen", w, h);
    set("time", time);
    set("look", look.x, look.y);
    // The same picture twice, for the title and what follows it, is one long shot.
    set("mixing", photos[i] === photos[j] ? 0 : k);
    set("sizeOne", one?.w ?? 1, one?.h ?? 1);
    set("sizeTwo", two?.w ?? 1, two?.h ?? 1);
    set("hasOne", one?.ready ? 1 : 0);
    set("hasTwo", two?.ready ? 1 : 0);
    set("fromAge", photos[i] === photos[j] ? k : i > 0 && photos[i] === photos[i - 1] ? 1 + k : k + 0.5);
    set("toAge", k * 0.5);
    set("ember", share((n) => photos[n] === null));
    warm += ((film.held ? 1 : 0) - warm) * (1 - Math.exp(-dt * (film.held ? 1.6 : 0.7)));
    set("warm", warm);
    set("side", share((n) => sides[n]));
    set("veil", 1 - share(starry));
    set("stars", share(starry));
    gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!ready && (one?.ready ?? true)) {
      ready = true;
      onReady();
    }
    // Softer on slow devices, so that it stays smooth
    if (raw > 0.1) return;
    slow += raw;
    if (++counted < 60) return;
    if (slow / counted > 0.022 && sharp > 0.6) sharp = Math.min(sharp, devicePixelRatio) * 0.75;
    slow = counted = 0;
  };
  const update = () => {
    const go = seen && !document.hidden && !stopped;
    if (go && !frame) {
      before = 0;
      frame = requestAnimationFrame(draw);
    } else if (!go && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const watch = new IntersectionObserver((e) => {
    seen = e.at(-1)!.isIntersecting;
    update();
  });
  watch.observe(host);
  document.addEventListener("visibilitychange", update);
  const lost = () => !stopped && onFail();
  canvas.addEventListener("webglcontextlost", lost);
  update();

  return () => {
    stopped = true;
    update();
    watch.disconnect();
    document.removeEventListener("visibilitychange", update);
    window.removeEventListener("pointermove", move);
    canvas.removeEventListener("webglcontextlost", lost);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
