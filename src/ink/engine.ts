import { clamp, hold, ramp } from "@/lib/ease";
import * as glsl from "./shaders";

export type Film = {
  /** 0 to 1 through the section. Scrolling writes it. */
  at: number;
  /** The chosen group, or null for all */
  group: number | null;
};
type Word = { el: HTMLElement; group: number };
type Options = { film: Film; words: Word[]; pigments: string[]; onReady: () => void; onFail: () => void };
type Surface = { texture: WebGLTexture; frame: WebGLFramebuffer; w: number; h: number };
type Pair = { read: Surface; write: Surface; swap: () => void };
type Values = Record<string, number | number[] | WebGLTexture>;

export function mount(host: HTMLElement, { film, words, pigments, onReady, onFail }: Options) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const canvas = document.createElement("canvas");
  const found = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!found?.getExtension("EXT_color_buffer_float") && !found?.getExtension("EXT_color_buffer_half_float")) throw new Error("No fluid support");
  const gl = found!;
  host.append(canvas);

  /* Programs */
  const compile = (type: number, text: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, glsl.vertex);
  const program = (fragment: string) => {
    const id = gl.createProgram()!;
    const shader = compile(gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(id, vertex);
    gl.attachShader(id, shader);
    gl.bindAttribLocation(id, 0, "at");
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || gl.getProgramInfoLog(id) || "Shader failed");
    const uniforms = new Map<string, { place: WebGLUniformLocation; type: number }>();
    for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
      const info = gl.getActiveUniform(id, i)!;
      uniforms.set(info.name, { place: gl.getUniformLocation(id, info.name)!, type: info.type });
    }
    return { id, uniforms };
  };
  type Program = ReturnType<typeof program>;
  const flow = program(glsl.flow), splat = program(glsl.splat), divergence = program(glsl.divergence), pressure = program(glsl.pressure);
  const settle = program(glsl.settle), bend = program(glsl.bend), ink = program(glsl.ink), shade = program(glsl.shade), show = program(glsl.show);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = (filter: number, mips = false) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const surface = (w: number, h: number, mips = false): Surface => {
    const t = texture(gl.LINEAR, mips);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    const frame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("No fluid support");
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture: t, frame, w, h };
  };
  const pair = (w: number, h: number): Pair => {
    const p: Pair = { read: surface(w, h), write: surface(w, h), swap: () => ([p.read, p.write] = [p.write, p.read]) };
    return p;
  };
  const drop = (s?: Surface) => s && (gl.deleteTexture(s.texture), gl.deleteFramebuffer(s.frame));

  let aspect = 1, dt = 0.016, time = 0;
  const run = (p: Program, to: Surface | null, values: Values) => {
    gl.useProgram(p.id);
    const w = to?.w ?? canvas.width, h = to?.h ?? canvas.height;
    let unit = 0;
    const all: Values = { aspect, dt, time, texel: [1 / w, 1 / h], ...values };
    for (const [name, { place, type }] of p.uniforms) {
      const v = all[name];
      if (type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v as WebGLTexture);
        gl.uniform1i(place, unit++);
      } else if (type === gl.FLOAT) gl.uniform1f(place, v as number);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(place, v as number[]);
      else gl.uniform3fv(place, v as number[]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
    gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /* The words are drawn where the page has placed them. */
  const letters = texture(gl.LINEAR, true), which = texture(gl.NEAREST), state = texture(gl.NEAREST);
  const table = new Float32Array(words.length * 2 * 4);
  const colours = pigments.map((hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 1.25)));
  const places = words.map(() => ({ x: 0.5, y: 0.5, w: 0.1 }));
  const now = words.map(() => ({ level: 1, sink: 0 }));
  words.forEach((w, i) => table.set([...colours[w.group], 1], (words.length + i) * 4));

  /* Finest first. water and ink are the short sides of their grids, rounds is how well
     the pressure is worked out, and sharp is canvas pixels for each page pixel. */
  const levels = [
    { water: 256, ink: 1080, rounds: 28, sharp: 1.5 },
    { water: 224, ink: 840, rounds: 24, sharp: 1.25 },
    { water: 176, ink: 640, rounds: 20, sharp: 1 },
    { water: 112, ink: 400, rounds: 14, sharp: 0.8 },
  ];
  const phone = { water: 144, ink: 640, rounds: 18, sharp: 2 };
  let level = small ? -1 : 0, quality = small ? phone : levels[0];
  let water: Pair, press: Pair, bent: Pair, dye: Pair, spread: Surface, lit: Surface;
  let width = 0, height = 0;
  const write = () => {
    const page = document.createElement("canvas");
    page.width = canvas.width;
    page.height = canvas.height;
    const pen = page.getContext("2d")!;
    pen.scale(canvas.width / width, canvas.height / height);
    const map = document.createElement("canvas");
    map.width = Math.ceil(width / 4);
    map.height = Math.ceil(height / 4);
    const marks = map.getContext("2d")!;
    const from = host.getBoundingClientRect();
    const boxes: number[][] = [];
    words.forEach(({ el }, i) => {
      const box = el.getBoundingClientRect(), style = getComputedStyle(el);
      const x = box.left - from.left, y = box.top - from.top;
      pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      if ("letterSpacing" in pen) pen.letterSpacing = style.letterSpacing;
      const m = pen.measureText("x");
      pen.fillStyle = "#fff";
      pen.fillText(el.dataset.word!, x, y + (box.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent);
      boxes.push([x, y, box.width, box.height]);
      places[i] = { x: (x + box.width / 2) / width, y: 1 - (y + box.height / 2) / height, w: box.width / width };
    });
    // Every place belongs to its nearest word: wide margins first, closer ones on top.
    for (let pad = 96; pad >= 0; pad -= 8) boxes.forEach(([x, y, w, h], i) => {
      marks.fillStyle = `rgb(${i + 1} 0 0)`;
      marks.fillRect(Math.round((x - pad) / 4), Math.round((y - pad) / 4), Math.round((w + pad * 2) / 4), Math.round((h + pad * 2) / 4));
    });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, letters);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, which);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  };
  const resize = (force = false) => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h || (!force && w === width && h === height)) return;
    width = w;
    height = h;
    aspect = w / h;
    const sharp = Math.min(window.devicePixelRatio, quality.sharp);
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
    const old = { water, dye, bent };
    [press].forEach((p) => p && (drop(p.read), drop(p.write)));
    drop(spread);
    drop(lit);
    const size = (short: number): [number, number] => (aspect > 1 ? [Math.round(short * aspect), short] : [short, Math.round(short / aspect)]);
    const grid = size(quality.water);
    water = pair(...grid);
    press = pair(...grid);
    bent = pair(...size(small ? 96 : 144)); // Coarse on purpose: letters should bend in wide curves.
    spread = surface(...grid);
    const inks = size(quality.ink);
    dye = pair(...inks);
    lit = surface(Math.round(inks[0] / 2), Math.round(inks[1] / 2), true);
    // What is already in the water stays there.
    for (const [from, to] of [[old.water, water], [old.dye, dye], [old.bent, bent]]) {
      if (!from) continue;
      run(splat, to.read, { source: from.read.texture, point: [0, 0], amount: [0, 0, 0], size: 1 });
      drop(from.read);
      drop(from.write);
    }
    write();
  };

  /* Pushing the water and adding ink */
  const push = (x: number, y: number, vx: number, vy: number, size: number) => {
    run(splat, water.write, { source: water.read.texture, point: [x, y], amount: [vx, vy, 0], size });
    water.swap();
  };
  const pour = (x: number, y: number, colour: number[], strength: number, size: number) => {
    run(splat, dye.write, { source: dye.read.texture, point: [x, y], amount: colour.map((c) => c * strength), size });
    dye.swap();
  };
  const mouse = { x: 0, y: 0, vx: 0, vy: 0, moved: false, known: false };
  const move = (e: PointerEvent) => {
    const box = host.getBoundingClientRect();
    const x = (e.clientX - box.left) / width, y = 1 - (e.clientY - box.top) / height;
    if (mouse.known) {
      mouse.vx += (x - mouse.x) * aspect;
      mouse.vy += y - mouse.y;
      mouse.moved = true;
    }
    Object.assign(mouse, { x, y, known: true });
  };
  window.addEventListener("pointermove", move, { passive: true });

  /* One drop for each group, falling as the page scrolls past its moment */
  const drops = pigments.map((_, i) => ({ from: 0.03 + i * 0.05, x: 0.5 + (((i * 2) % pigments.length) / Math.max(1, pigments.length - 1) - 0.5) * 0.68, age: -1 }));
  let chosen: number | null = null, surge = 0;

  const step = () => {
    const p = film.at;
    time += dt;
    const ending = ramp(p, 0.87, 0.97);
    const room = Math.min(1, 0.3 + aspect * 0.5); // Smaller drops on a narrow screen
    drops.forEach((d, i) => {
      if (p < d.from) d.age = -1;
      else if (d.age < 0) d.age = p > 0.5 ? 9 : 0; // Arriving from below, the drops have long fallen.
      if (d.age < 0 || d.age > 2.4) return;
      d.age += dt;
      const strength = Math.exp(-d.age * 1.3);
      const x = d.x + Math.sin(d.age * 9 + i) * 0.006, y = 0.93 - Math.min(d.age, 0.8) * 0.2;
      push(x, y, Math.sin(d.age * 7 + i * 2) * 5 * dt, -17 * room * strength * dt, 0.055 * room);
      // Poured in pulses, some paler, so that the folds show inside the drop as well
      const pulse = 0.5 + 0.5 * Math.sin(d.age * 31 + i), pale = 0.3 * (0.5 + 0.5 * Math.sin(d.age * 19 + i * 2));
      pour(x, y, colours[i].map((c) => c + (1 - c) * pale), 46 * room * strength * (0.12 + pulse * pulse) * dt, 0.03 * room);
      // Two small drops follow beside it.
      for (const [after, side] of [[0.45, 1], [0.95, -1]]) {
        const age = d.age - after;
        if (age > 0 && age < 0.3) pour(d.x + (side * (i % 2 ? -0.085 : 0.085) * room) / aspect, 0.9 - age * 0.25, colours[i], 34 * dt, 0.013 * room);
      }
    });

    if (film.group !== chosen) {
      chosen = film.group;
      surge = chosen === null ? 0 : 1;
    }
    surge *= Math.exp(-dt * 1.5);
    const gather = clamp((p - 0.27) / 0.24) * (1 - ramp(p, 0.87, 0.97));
    const settled = hold(p, 0.42, 0.56, 0.87, 0.95);
    words.forEach((word, i) => {
      const mine = chosen === null || word.group === chosen;
      const n = now[i], ease = 1 - Math.exp(-dt * 3.2);
      n.level += ((chosen === null ? 1 : mine ? 1.9 : 0.2) - n.level) * ease;
      n.sink += ((mine ? 0 : 0.002) - n.sink) * ease * 0.6;
      table.set([0, n.level, n.sink, mine ? 0.5 + (chosen === null ? 0 : 0.5) + surge * 4 + ending * 2 : 0], i * 4);
      if (mine && surge > 0.12) push(places[i].x + Math.sin(time * 5 + i * 2.4) * places[i].w * 0.5, places[i].y, Math.sin(time * 3.1 + i) * surge * 0.9 * dt, Math.cos(time * 4.3 + i * 1.7) * surge * 1.3 * dt, 0.11);
    });
    gl.bindTexture(gl.TEXTURE_2D, state);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, words.length, 2, 0, gl.RGBA, gl.FLOAT, table);

    if (mouse.moved) {
      const speed = Math.hypot(mouse.vx, mouse.vy), limit = Math.min(1, 0.12 / (speed + 0.0001));
      push(mouse.x, mouse.y, mouse.vx * limit * 8, mouse.vy * limit * 8, 0.075);
      mouse.vx = mouse.vy = 0;
      mouse.moved = false;
    }

    run(flow, water.write, { water: water.read.texture, dye: dye.read.texture, swirl: ending, weight: 0.07 * room * (1 - ramp(p, 0.25, 0.4)) });
    water.swap();
    run(divergence, spread, { water: water.read.texture });
    for (let i = 0; i < quality.rounds; i++) {
      run(pressure, press.write, { press: press.read.texture, spread: spread.texture });
      press.swap();
    }
    run(settle, water.write, { press: press.read.texture, water: water.read.texture });
    water.swap();
    run(bend, bent.write, { water: water.read.texture, bent: bent.read.texture });
    bent.swap();
    const text = { words: letters, which, state, gather, count: words.length, bent: bent.read.texture };
    run(ink, dye.write, { ...text, water: water.read.texture, dye: dye.read.texture, fade: 0.05 + settled * 0.33 + (chosen === null ? 0 : 0.25) });
    dye.swap();
    run(shade, lit, { dye: dye.read.texture });
    gl.bindTexture(gl.TEXTURE_2D, lit.texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    run(show, null, { ...text, dye: dye.read.texture, lit: lit.texture, dim: 1 - ramp(p, 0.94, 1) });
  };

  let frame = 0, before = 0, onScreen = false, ready = false, stopped = false, slow = 0, counted = 0, strikes = 0;
  const loop = (at: number) => {
    frame = requestAnimationFrame(loop);
    const raw = before ? (at - before) / 1000 : 0.016;
    before = at;
    if (!width) return;
    dt = clamp(raw / 0.033) * 0.033;
    step();
    if (raw > 0.1) return; // A single hiccup, such as a tab waking up
    slow += raw;
    if (++counted < 50) return;
    // If it stays slow, go down one level. The ink stays where it is.
    strikes = slow / counted > 0.024 ? strikes + 1 : 0;
    if (strikes > 1 && level < levels.length - 1) {
      level = level < 0 ? 3 : level + 1; // A phone goes straight to the lightest.
      quality = levels[level];
      strikes = 0;
      resize(true);
    }
    slow = counted = 0;
  };
  const update = () => {
    const go = ready && onScreen && !document.hidden && !stopped;
    if (go && !frame) {
      before = slow = counted = 0;
      mouse.known = false;
      frame = requestAnimationFrame(loop);
    } else if (!go && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const watch = new IntersectionObserver((entries) => {
      const e = entries.at(-1)!; // The newest: several can arrive together
    onScreen = e.isIntersecting;
    update();
  });
  watch.observe(host);
  const sizes = new ResizeObserver(() => ready && resize());
  sizes.observe(host);
  document.addEventListener("visibilitychange", update);
  const lost = () => !stopped && onFail();
  canvas.addEventListener("webglcontextlost", lost);

  document.fonts.ready.then(() => {
    if (stopped) return;
    resize();
    ready = true;
    onReady();
    update();
  }).catch(lost);

  return () => {
    stopped = true;
    update();
    watch.disconnect();
    sizes.disconnect();
    document.removeEventListener("visibilitychange", update);
    window.removeEventListener("pointermove", move);
    canvas.removeEventListener("webglcontextlost", lost);
    gl.getExtension("WEBGL_lose_context")?.loseContext(); // Frees everything at once.
    canvas.remove();
  };
}
