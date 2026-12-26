/* Water is a grid of speeds. Each frame the speeds carry themselves, the ink and
   the letters along, and then pressure keeps the water from piling up anywhere. */

export const vertex = /* glsl */ `#version 300 es
  in vec2 at;
  out vec2 uv;
  void main() { uv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }
`;

const head = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform float aspect, dt, time;
  uniform vec2 texel;
  vec2 back(vec2 p, vec2 speed) { return p - dt * speed / vec2(aspect, 1.0); }
`;

/** Speeds move themselves, with a slow current, the swirl at the end and curling edges. */
export const flow = /* glsl */ `${head}
  uniform sampler2D water, dye;
  uniform float swirl, weight;
  float turn(vec2 p) {
    return texture(water, p + vec2(texel.x, 0)).y - texture(water, p - vec2(texel.x, 0)).y
         - texture(water, p + vec2(0, texel.y)).x + texture(water, p - vec2(0, texel.y)).x;
  }
  void main() {
    vec2 v = texture(water, back(uv, texture(water, uv).xy)).xy * exp(-dt * 0.55);
    float c = turn(uv);
    vec2 edge = vec2(abs(turn(uv + vec2(0, texel.y))) - abs(turn(uv - vec2(0, texel.y))),
                     abs(turn(uv - vec2(texel.x, 0))) - abs(turn(uv + vec2(texel.x, 0))));
    v += edge / (length(edge) + 0.0005) * c * dt * 1.3;
    // Ink is heavier than water, so it sinks, and its underside breaks into fingers.
    vec3 load = texture(dye, uv).rgb;
    v.y -= dt * weight * min(max(load.r, max(load.g, load.b)), 1.6);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    v += dt * 0.022 * vec2(sin(p.y * 7.0 + time * 0.31) + sin(p.y * 3.1 - time * 0.17), sin(p.x * 5.3 - time * 0.23) + sin(p.x * 2.3 + time * 0.13));
    v += dt * swirl * 1.5 * vec2(-p.y, p.x) * exp(-dot(p, p) * 1.6);
    vec2 wall = smoothstep(vec2(0.0), texel * 5.0, uv) * smoothstep(vec2(0.0), texel * 5.0, 1.0 - uv);
    color = vec4(clamp(v * wall.x * wall.y, -3.0, 3.0), 0.0, 1.0);
  }
`;

/** Adds a soft round push, or a soft round drop of ink. */
export const splat = /* glsl */ `${head}
  uniform sampler2D source;
  uniform vec2 point;
  uniform vec3 amount;
  uniform float size;
  void main() {
    vec2 p = (uv - point) * vec2(aspect, 1.0);
    color = vec4(texture(source, uv).rgb + amount * exp(-dot(p, p) / (size * size)), 1.0);
  }
`;

export const divergence = /* glsl */ `${head}
  uniform sampler2D water;
  void main() {
    color = vec4(0.5 * (texture(water, uv + vec2(texel.x, 0)).x - texture(water, uv - vec2(texel.x, 0)).x
                      + texture(water, uv + vec2(0, texel.y)).y - texture(water, uv - vec2(0, texel.y)).y), 0, 0, 1);
  }
`;
export const pressure = /* glsl */ `${head}
  uniform sampler2D press, spread;
  void main() {
    color = vec4((texture(press, uv + vec2(texel.x, 0)).x + texture(press, uv - vec2(texel.x, 0)).x
                + texture(press, uv + vec2(0, texel.y)).x + texture(press, uv - vec2(0, texel.y)).x - texture(spread, uv).x) * 0.25, 0, 0, 1);
  }
`;
export const settle = /* glsl */ `${head}
  uniform sampler2D press, water;
  void main() {
    vec2 slope = 0.5 * vec2(texture(press, uv + vec2(texel.x, 0)).x - texture(press, uv - vec2(texel.x, 0)).x,
                            texture(press, uv + vec2(0, texel.y)).x - texture(press, uv - vec2(0, texel.y)).x);
    color = vec4(texture(water, uv).xy - slope, 0, 1);
  }
`;

/** How far the water has pulled the letters. They always drift back. */
export const bend = /* glsl */ `${head}
  uniform sampler2D water, bent;
  void main() {
    vec2 v = texture(water, uv).xy;
    vec2 p = back(uv, v);
    // Smoothed with its surroundings, so letters bend and never tear.
    vec2 near = (texture(bent, p + vec2(texel.x, 0) * 1.5).xy + texture(bent, p - vec2(texel.x, 0) * 1.5).xy
               + texture(bent, p + vec2(0, texel.y) * 1.5).xy + texture(bent, p - vec2(0, texel.y) * 1.5).xy) * 0.25;
    vec2 b = mix(texture(bent, p).xy, near, 0.6) * exp(-dt * 1.7) + v * dt * 0.42;
    color = vec4(b * min(1.0, 0.05 / (length(b) + 0.0001)), 0, 1);
  }
`;

/* words: the letters. which: the number of the word at each place.
   state: one column a word. Row 0 is unused, strength, sink and bleed. Row 1 is its colour. */
const lookup = /* glsl */ `
  uniform sampler2D words, which, state;
  uniform float count, gather;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  /** The words form from the top left down, along an uneven front. */
  float formed(vec2 p) {
    float order = (1.0 - p.y) * 0.65 + p.x * 0.3 + noise(p * vec2(aspect, 1.0) * 4.0) * 0.35;
    return smoothstep(0.0, 1.0, (gather * 1.95 - order) / 0.65);
  }
  bool find(vec2 p, out vec4 now, out vec3 pigment) {
    float id = floor(texture(which, p).r * 255.0 + 0.5);
    if (id < 0.5 || id > count) return false;
    now = texelFetch(state, ivec2(int(id) - 1, 0), 0);
    pigment = texelFetch(state, ivec2(int(id) - 1, 1), 0).rgb;
    return true;
  }
`;

/** Ink is carried along and thins out. The letters keep bleeding a little. */
export const ink = /* glsl */ `${head}
  uniform sampler2D water, dye, bent;
  uniform float fade;
  ${lookup}
  /** Speed between the grid points, without the creases that straight blending leaves in the ink */
  vec2 speed(vec2 p) {
    vec2 size = vec2(textureSize(water, 0)), at = p * size - 0.5, f = fract(at), i = floor(at);
    vec2 a = f * f, b = a * f;
    vec2 w0 = (1.0 - 3.0 * f + 3.0 * a - b) / 6.0, w1 = (4.0 - 6.0 * a + 3.0 * b) / 6.0, w3 = b / 6.0, w2 = 1.0 - w0 - w1 - w3;
    vec2 g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 0.5 + w1 / g0) / size, h1 = (i + 1.5 + w3 / g1) / size;
    return (texture(water, h0).xy * g0.x + texture(water, vec2(h1.x, h0.y)).xy * g1.x) * g0.y
         + (texture(water, vec2(h0.x, h1.y)).xy * g0.x + texture(water, h1).xy * g1.x) * g1.y;
  }
  /** A sharp reading of the ink (Catmull-Rom). Plain blending would blur it a little every frame. */
  vec3 crisp(vec2 p) {
    vec2 size = vec2(textureSize(dye, 0)), at = p * size, mid = floor(at - 0.5) + 0.5, f = at - mid;
    vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
    vec2 w = w1 + w2, a = (mid - 1.0) / size, b = (mid + w2 / w) / size, c = (mid + 2.0) / size;
    vec4 sum = vec4(texture(dye, b).rgb, 1.0) * w.x * w.y
      + vec4(texture(dye, vec2(b.x, a.y)).rgb, 1.0) * w.x * w0.y + vec4(texture(dye, vec2(b.x, c.y)).rgb, 1.0) * w.x * w3.y
      + vec4(texture(dye, vec2(a.x, b.y)).rgb, 1.0) * w0.x * w.y + vec4(texture(dye, vec2(c.x, b.y)).rgb, 1.0) * w3.x * w.y;
    // Never brighter or darker than the ink around it, which keeps rings from forming at edges.
    ivec2 i = ivec2(mid - 0.5), last = textureSize(dye, 0) - 1;
    vec3 q = texelFetch(dye, clamp(i, ivec2(0), last), 0).rgb, r = texelFetch(dye, clamp(i + ivec2(1, 0), ivec2(0), last), 0).rgb;
    vec3 s = texelFetch(dye, clamp(i + ivec2(0, 1), ivec2(0), last), 0).rgb, t = texelFetch(dye, clamp(i + 1, ivec2(0), last), 0).rgb;
    return clamp(sum.rgb / sum.a, min(min(q, r), min(s, t)), max(max(q, r), max(s, t)));
  }
  void main() {
    vec2 v = speed(uv);
    // Eddies too small for the grid, stronger where the water moves. They draw out fine threads.
    vec2 e = uv * vec2(aspect, 1.0) * 23.0;
    float lively = min(length(v), 0.5);
    v += lively * 0.11 * vec2(sin(e.y * 1.7 + time * 0.9 + sin(e.x * 1.3)) + 0.6 * sin(e.y * 3.9 - time * 1.3 + e.x), sin(e.x * 1.9 - time * 0.8 + sin(e.y * 1.1)) + 0.6 * sin(e.x * 4.3 + time * 1.1 - e.y));
    vec3 c = crisp(back(uv, v)) * exp(-dt * fade);
    vec2 p = uv - texture(bent, uv).xy / vec2(aspect, 1.0);
    vec4 now; vec3 pigment;
    float r = gather > 0.0 ? formed(uv) : 0.0;
    if (r > 0.0 && find(p, now, pigment)) c += textureLod(words, p, 1.5 + (1.0 - r) * 2.5).a * pigment * now.w * (r + r * (1.0 - r) * 9.0) * dt;
    color = vec4(min(c, vec3(4.0)), 1.0);
  }
`;

/** Towards the light, which stands above and to the left */
const lamp = "const vec2 lamp = vec2(-0.5, 0.866);";

/** How much light reaches each place through the ink in front of it, and the ink's colour for its glow. */
export const shade = /* glsl */ `${head}
  uniform sampler2D dye;
  ${lamp}
  void main() {
    float blocked = 0.0, reach = 0.006;
    for (int i = 0; i < 12; i++) {
      vec3 d = texture(dye, uv + lamp * reach / vec2(aspect, 1.0)).rgb;
      float gap = reach * 0.3;
      blocked += min(max(d.r, max(d.g, d.b)), 2.0) * gap;
      reach += gap;
    }
    vec3 d = texture(dye, uv).rgb;
    float most = max(max(d.r, d.g), max(d.b, 0.0001));
    float light = exp(-blocked * 4.2);
    color = vec4(d / most * (1.0 - exp(-most * 1.4)) * (0.3 + 0.7 * light), light);
  }
`;

export const show = /* glsl */ `${head}
  uniform sampler2D dye, bent, lit;
  ${lamp}
  /** Thickness of the ink. It keeps rising in thick ink, so folds show there too. */
  float deep(vec2 p) { vec3 d = texture(dye, p).rgb; return log(1.0 + 1.6 * max(d.r, max(d.g, d.b))); }
  vec2 slope(float r) {
    vec2 e = vec2(r / aspect, r);
    return vec2(deep(uv + vec2(e.x, 0)) - deep(uv - vec2(e.x, 0)), deep(uv + vec2(0, e.y)) - deep(uv - vec2(0, e.y))) / (2.0 * r);
  }
  uniform float dim;
  ${lookup}
  void main() {
    // Ink as a lit cloud: thin ink lets light through, thick ink casts a shadow on itself.
    vec3 d = texture(dye, uv).rgb;
    float most = max(max(d.r, d.g), max(d.b, 0.0001));
    float cover = 1.0 - exp(-most * 1.7);
    vec3 hue = d / most;
    vec4 around = texture(lit, uv);
    vec3 normal = normalize(vec3(-slope(0.0016) * 0.010 - slope(0.007) * 0.022, 1.0));
    vec3 sun = normalize(vec3(lamp * 0.85, 0.62));
    float facing = clamp(dot(normal, sun) * 0.72 + 0.28, 0.0, 1.0);
    float light = around.a * facing;
    vec3 shadow = pow(hue, vec3(2.3)) * 0.2, bright = pow(hue, vec3(1.15)) * 1.06;
    vec3 cloud = mix(shadow, bright, smoothstep(0.02, 0.8, light)) * cover;
    cloud += bright * cover * (1.0 - cover) * 0.55 * around.a; // Light through the thin edges
    float shine = pow(max(dot(normal, normalize(sun + vec3(0, 0, 1))), 0.0), 42.0);
    cloud += mix(hue, vec3(1.0), 0.6) * shine * 0.3 * around.a * cover * smoothstep(0.02, 0.3, length(normal.xy));
    // A soft glow in the water around it
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 6; i++) { float t = float(i) * 1.047; glow += textureLod(lit, uv + vec2(cos(t) / aspect, sin(t)) * 0.03, 4.0).rgb; }
    cloud += glow / 6.0 * 0.13 * (1.0 - cover * 0.7);
    // Quieter behind the headline and the buttons
    cloud *= 1.0 - 0.62 * smoothstep(0.68, 0.78, uv.y) * smoothstep(0.75, 0.45, uv.x);
    vec2 q = (uv - vec2(0.5, 0.62)) * vec2(aspect * 0.7, 1.0);
    vec3 c = vec3(0.010, 0.022, 0.030) * exp(-dot(q, q) * 4.0) + cloud * mix(0.95, 0.5, formed(uv));

    // The letters: blurred and scattered at first, then gathering into shape
    vec2 p = uv - texture(bent, uv).xy / vec2(aspect, 1.0);
    vec4 now; vec3 pigment;
    float r = formed(uv);
    if (r > 0.001) {
      float loose = 1.0 - r;
      vec2 scatter = vec2(noise(uv * vec2(aspect, 1.0) * 7.0 + time * 0.12), noise(uv * vec2(aspect, 1.0) * 7.0 + 40.0 - time * 0.1)) - 0.5;
      p += scatter * loose * 0.11 / vec2(aspect, 1.0);
      if (find(p, now, pigment)) {
      // A sinking word must not uncover a slice of the one above it.
      float mine = texture(which, p).r;
      p.y += now.z;
      float letter = textureLod(words, p, loose * 4.5).a * smoothstep(0.0, 0.7, r) * step(abs(texture(which, p).r - mine), 0.002);
      vec3 tint = mix(pigment, vec3(1.0), 0.62 - 0.5 * clamp(now.y - 1.0, 0.0, 1.0));
      c = mix(c, tint, letter * min(now.y, 1.0));
      }
    }
    c *= smoothstep(0.0, 0.1, uv.y) * smoothstep(1.0, 0.93, uv.y) * dim;
    c = pow(max(c, 0.0), vec3(0.92));
    color = vec4(c + (hash(gl_FragCoord.xy + fract(time) * 61.0) - 0.5) * 0.022 * dim, 1.0);
  }
`;
