import { randomFrom } from "@/lib/random";

const VERTEX = `#version 300 es
in vec2 corner; in vec4 place; in vec3 look;
uniform vec2 size; uniform float time;
out vec2 uv; out float near; out float up;
void main() {
  // place: x, distance (0 far, 1 near), picture, pushed by the cursor. look: height, mirrored, phase
  near = place.y; up = corner.y;
  float tall = look.x * size.y;
  float ground = size.y * mix(0.8, 1.13, near * near);
  float gust = sin(time * 0.8 - place.x * 4.0 + near) * 0.5 + 0.5;
  float wind = (0.03 + 0.1 * gust * gust) + sin(time * 2.6 + look.z * 6.3 - place.x * 9.0) * 0.022 * (0.5 + gust);
  float lean = (wind + place.w) * corner.y * corner.y;
  vec2 at = vec2(place.x * size.x + (corner.x - 0.5 + lean) * tall, ground - (corner.y * (1.0 - lean * lean * 0.5) - 0.03) * tall);
  float side = look.y > 0.5 ? 1.0 - corner.x : corner.x;
  uv = vec2((mod(place.z, 4.0) + mix(0.004, 0.996, side)) / 4.0, (floor(place.z / 4.0) + 1.0 - mix(0.004, 0.996, corner.y)) / 2.0);
  gl_Position = vec4(at / size * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec2 uv; in float near; in float up;
uniform sampler2D grass;
out vec4 colour;
void main() {
  // Out of focus very close to the lens
  vec4 c = texture(grass, uv, smoothstep(0.72, 1.0, near) * 2.6 - 0.4);
  c *= smoothstep(0.02, mix(0.3, 0.12, near), up) * (1.0 - smoothstep(0.84, 0.88, up)); // The top edge belongs to the next picture
  // Far grass takes the colour of the hillside in the photograph
  c.rgb = mix(c.rgb, vec3(0.3, 0.39, 0.19) * c.a, (1.0 - near) * 0.5);
  colour = c * vec4(vec3(mix(1.05, 0.8, near) * mix(0.62, 1.12, up)), 1.0);
}`;

type Paint = { w: number; h: number; t: number; dt: number; density: number; pointer: { x: number; y: number } | null; still: boolean };

/** Pictures of real grass that bend in the wind and away from the cursor. Null without WebGL. */
export function createMeadow(picture: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const attribute = (name: string, data: Float32Array, size: number, each: number) => {
    const buffer = gl.createBuffer(), at = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, each ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(at, each);
    return buffer;
  };
  const STEPS = 7, MOST = 260;
  attribute("corner", Float32Array.from({ length: (STEPS + 1) * 4 }, (_, i) => (i % 2 ? Math.floor(i / 4) / STEPS : (i >> 1) % 2)), 2, 0);
  const place = new Float32Array(MOST * 4), look = new Float32Array(MOST * 3);
  let count = 0, shape = 0;
  const placeBuffer = attribute("place", place, 4, 1), lookBuffer = attribute("look", look, 3, 1);

  // Narrow screens need fewer plants
  const plant = (ratio: number) => {
    const rnd = randomFrom(9);
    count = Math.round(Math.min(MOST, 70 + ratio * 110));
    for (let i = 0; i < count; i++) {
      const near = i / (count - 1);
      place.set([rnd() * 1.16 - 0.08, near, Math.floor(rnd() * 8), 0], i * 4);
      look.set([(0.13 + near * near * 0.5) * (0.8 + rnd() * 0.45), rnd() > 0.5 ? 1 : 0, rnd()], i * 3);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, lookBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, look);
  };

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const size = gl.getUniformLocation(program, "size"), time = gl.getUniformLocation(program, "time");

  return {
    canvas,
    paint({ w, h, t, dt, density, pointer, still }: Paint) {
      if (gl.isContextLost()) return;
      const [pw, ph] = [Math.round(w * density), Math.round(h * density)];
      if (canvas.width !== pw || canvas.height !== ph) [canvas.width, canvas.height] = [pw, ph];
      if (Math.abs(shape - w / h) > 0.05) plant((shape = w / h));
      const ease = still ? 1 : 1 - Math.exp(-dt * 4.5);
      for (let i = 0; i < count; i++) {
        const k = i * 4, near = place[k + 1], reach = 50 + near * 110;
        const away = pointer && pointer.y > h * 0.5 ? place[k] * w - pointer.x : null;
        const goal = away === null ? 0 : (away < 0 ? -1 : 1) * Math.exp(-((away / reach) ** 2)) * 0.95;
        place[k + 3] += (goal - place[k + 3]) * ease;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, placeBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, place);
      gl.viewport(0, 0, pw, ph);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(size, w, h);
      gl.uniform1f(time, t);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (STEPS + 1) * 2, count);
    },
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
