import * as THREE from "three";
import { clamp, ramp } from "./ease";
import { randomFrom } from "./random";
import { FULL, shapeTree } from "./treeShape";

/* A tree that grows from a seed, in photographs of real bark, leaves, soil and grass.
   Colours are kept as square roots, so the dark parts stay smooth. The alpha of the picture
   holds the light of the sky, from which the sunbeams are made. */

const COMMON = /* glsl */ `
  uniform float uClear, uTime, uGrown, uNight, uRain; uniform vec3 uSun, uSunColour, uAir, uSoft, uEye;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  float cloud(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
  vec3 air(vec3 c, vec3 at) { vec3 v = at - uEye; float far = 1. - exp(-pow(length(v) * .0105 * uClear, 2.)); return mix(c, uAir + uSunColour * .22 * pow(max(dot(normalize(v), uSun), 0.), 8.), far); }`;
const WIND = /* glsl */ `
  vec3 wind(vec3 p, float way) { float s = way * way * .0011; float g = sin(uTime * .7 + p.x * .22) + .5 * sin(uTime * 1.7 + p.z * .5); return p + vec3(g, 0., g * .4) * s; }`;

const SKY = /* glsl */ `
  varying vec2 vUv; uniform mat4 uBack; uniform vec3 uTop;
  void main() {
    vec4 q = uBack * vec4(vUv * 2. - 1., 1., 1.); vec3 d = normalize(q.xyz / q.w - uEye);
    float h = max(d.y, 0.), s = max(dot(d, uSun), 0.);
    vec3 c = mix(uAir, uTop, 1. - exp(-h * 5.));
    vec2 p = d.xz / (h + .22);
    float m = cloud(p * 1.1 + uTime * .012), n = cloud(p * 2.7 - uTime * .008 + m);
    float bank = smoothstep(.42, .8, m * .65 + n * .4) * smoothstep(.0, .16, d.y);
    c = mix(c, mix(uTop * .7 + uAir * .35, uAir * 1.1 + uSunColour * (.12 + .5 * pow(s, 10.)), n), bank * mix(.62, .3, uNight));
    float disc = pow(s, mix(900., 2600., uNight)) * mix(1., .45, uNight), glow = pow(s, 30.) * .34 + pow(s, 5.) * .13;
    c += uSunColour * (glow + disc * 2.2) * (1. - uRain * .55);
    // Stars
    vec2 g = vec2(atan(d.x, -d.z), d.y) * 110.; vec2 cell = floor(g); float k = hash(cell);
    vec2 o = g - cell - .5 - (vec2(hash(cell + 3.), hash(cell + 8.)) - .5) * .7;
    c += vec3(.85, .92, 1.) * step(.88, k) * exp(-dot(o, o) * 70.) * uNight * smoothstep(.02, .25, d.y) * (1. - bank) * (.7 + .5 * sin(uTime * 2. + k * 900.)) * (k - .85) * 9.;
    // Woods far away, in the mist
    float a = atan(d.x, -d.z);
    for (int i = 0; i < 3; i++) { float f = float(i), t = .058 - f * .017 + (cloud(vec2(a * (9. + f * 7.) + f * 31., f)) - .45) * (.075 - f * .012); float inside = smoothstep(t + .006, t - .006, d.y); vec3 w = mix(uAir * .97, uTop * .28 + uSoft * vec3(.05, .08, .04), .2 + f * .2); c = mix(c, w, inside); glow *= 1. - inside * .9; disc *= 1. - inside; }
    gl_FragColor = vec4(sqrt(c), clamp(glow * 1.5 + disc, 0., 1.));
  }`;

const GROUND = /* glsl */ `
  varying vec3 vAt; uniform sampler2D uMap, uBump; uniform float uSeed, uCrown;
  void main() {
    float far = length(vAt - uEye), k = smoothstep(1.2, 5., far);
    vec2 p = vAt.xz; mat2 turn = mat2(.8, .6, -.6, .8);
    vec3 a = texture2D(uMap, p * 1.55).rgb, b = texture2D(uMap, turn * p * .27).rgb, c = mix(a, b, k * .75); c *= c;
    vec3 n = mix(texture2D(uBump, p * 1.55).rgb, texture2D(uBump, turn * p * .27).rgb, k * .75) * 2. - 1.; n = normalize(vec3(n.x * 1.4, n.z, -n.y * 1.4));
    float patchy = cloud(p * .35);
    c = mix(c, vec3(.075, .105, .03) * (.6 + patchy), smoothstep(1.2, 7., length(p)) * .75);
    float sun = max(dot(n, uSun), 0.) * 1.7 + pow(max(dot(n, normalize(uSun + normalize(uEye - vAt))), 0.), 24.) * (.12 + uRain * .7);
    // The shade under the crown, with spots of light in it
    vec2 s = p + uSun.xz / max(uSun.y, .3) * uCrown * .5; float in_ = smoothstep(1.15, .35, length(s) / max(uCrown, .02)) * smoothstep(.02, .3, uCrown);
    float spots = smoothstep(.55, .75, noise(p * 2.6 + uTime * .12) * .6 + noise(p * 6. - uTime * .1) * .4);
    float shade = 1. - in_ * (.86 - spots * .55);
    float foot = 1. - .75 * exp(-max(length(p) - uCrown * .09, 0.) / max(uCrown * .09, .02)) * step(.03, uCrown);
    c *= uSoft * (.55 + .45 * shade) * foot * (.5 + .5 * n.y) + uSunColour * sun * shade;
    // The light of the seed in the soil
    float d = length(p); c += (c * 5. + .03) * vec3(1., .55, .2) * uSeed * exp(-d * 15.) * (.35 + max(dot(n, normalize(vec3(-p.x, .05, -p.y))), 0.) * 1.6);
    gl_FragColor = vec4(sqrt(mix(air(c, vAt), uAir * .97, smoothstep(22., 120., far * uClear))), 0.);
  }`;

const WOOD_V = /* glsl */ `
  attribute vec3 along; attribute vec2 grow; varying vec3 vAt, vN, vT, vB; varying vec2 vUv; varying float vR, vWay;
  void main() {
    float left = max(uGrown - grow.x, 0.); vR = grow.y * pow(left / (${FULL.toFixed(1)} + .4 - grow.x), 1.45) + min(left * .035, .0019);
    vec3 p = wind(position, grow.x) + normal * vR;
    vAt = p; vN = normal; vB = along; vT = cross(normal, along); vUv = uv; vWay = grow.x;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const WOOD = /* glsl */ `
  varying vec3 vAt, vN, vT, vB; varying vec2 vUv; varying float vR, vWay; uniform float uSeed; uniform sampler2D uMap, uBump;
  void main() {
    if (vWay > uGrown) discard;
    vec3 t = texture2D(uBump, vUv).rgb * 2. - 1.; float young = smoothstep(.035, .006, vR);
    vec3 n = normalize(normalize(vN) * t.z + (normalize(vT) * t.x + normalize(vB) * t.y) * 1.5 * (1. - young));
    vec3 c = texture2D(uMap, vUv).rgb; c = c * c * 1.5; c = mix(c, vec3(.16, .3, .06), young);
    vec3 v = normalize(uEye - vAt);
    float deep = mix(.3, 1., smoothstep(uGrown * .75, uGrown * .15, vAt.y)) * mix(.45, 1., smoothstep(0., .5 * min(uGrown * .2, 1.), vAt.y));
    float rim = pow(1. - max(dot(n, v), 0.), 3.) * max(dot(-v, uSun) * .6 + .4, 0.);
    c *= uSoft * (.75 + .35 * n.y) * deep + uSunColour * (max(dot(n, uSun), 0.) * 1.5 + rim * 1.8) * mix(.5, 1., deep);
    c += vec3(.5, .42, .1) * young * uSeed * exp(-vAt.y * 22.) * .5;
    gl_FragColor = vec4(sqrt(air(c, vAt)), 0.);
  }`;

const LEAF_V = /* glsl */ `
  attribute vec3 at, to; attribute vec4 life; attribute vec2 roll; varying vec3 vAt, vN; varying vec2 vUv; varying float vDeep, vTone;
  void main() {
    float one = 1. - life.w, open = smoothstep(0., mix(1., .06 + life.y * .5, one), uGrown - life.y) * (1. - smoothstep(life.z, life.z * 1.35, uGrown - life.y));
    float size = life.x * open;
    vec3 root = at; if (life.z > 49. && life.z < 51.) { root = vec3(.02 * uGrown, uGrown - .024 - life.y * .1, .01 * uGrown); size = life.x * smoothstep(.01, .13, uGrown - life.y) * (1. + min(uGrown, 1.4) * 1.3) * (1. - smoothstep(1.7, 2.5, uGrown)); }
    vec3 y = to, x = normalize(cross(y, abs(y.y) > .9 ? vec3(1, 0, 0) : vec3(0, 1, 0))), z = cross(x, y);
    float a = roll.x * life.w; x = x * cos(a) + z * sin(a); z = cross(x, y);
    float flutter = sin(uTime * (2. + roll.y * 2.) + roll.x * 5.) * (.05 + uRain * .06);
    vec2 q = position.xy; float bend = q.y * q.y * mix(.3, .42, one) + abs(q.x) * abs(q.x) * mix(.5, -.55, one) + flutter * q.y;
    vec3 p = wind(root, life.y) + (x * q.x + y * q.y) * size; p += (one > .5 ? vec3(0., -1., 0.) : z) * bend * size;
    vN = normalize(z + (one > .5 ? vec3(0.) : y * q.y * -.5));
    float tall = uGrown * .74; vec3 r = (p - vec3(0., tall * .68, 0.)) / vec3(tall * .62, tall * .42, tall * .62);
    vDeep = one > .5 ? 1. : smoothstep(.25, 1.05, length(r)) * (.72 + .28 * smoothstep(-.7, .7, r.y));
    if (one < .5) vN = normalize(vN * .55 + normalize(r + 1e-4));
    vTone = roll.y; vAt = p; vUv = vec2((uv.x + life.w) * .5, mix(uv.y, 1. - uv.y, one));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const LEAF = /* glsl */ `
  varying vec3 vAt, vN; varying vec2 vUv; varying float vDeep, vTone; uniform sampler2D uMap;
  void main() {
    vec4 t = texture2D(uMap, vUv); vec2 px = fwidth(vUv) * vec2(1024., 512.);
    if (t.a * (1. + max(0., log2(max(px.x, px.y))) * .28) < .5) discard;
    vec3 c = t.rgb * t.rgb * mix(vec3(.55, .8, .5), vec3(.95, .98, .62), vTone), v = normalize(uEye - vAt), n = normalize(vN);
    float side = dot(n, uSun), through = pow(max(dot(-v, uSun), 0.), 3.) * .9 + .25;
    vec3 light = uSoft * (.62 + .4 * n.y) * mix(.22, 1., vDeep) + uSunColour * (max(side, 0.) * .95 + max(-side * .5 + .5, 0.) * through * vec3(.95, 1.02, .36)) * mix(.1, 1., vDeep * vDeep);
    light += pow(max(dot(reflect(-uSun, n), v), 0.), 18.) * uSunColour * (.1 + uRain * .3);
    gl_FragColor = vec4(sqrt(air(c * light, vAt)), 0.);
  }`;

const GRASS_V = /* glsl */ `
  attribute vec4 place; attribute float look; varying vec2 vUv; varying vec3 vAt; varying float vUp;
  void main() {
    vec2 q = position.xy; vec3 p = vec3(place.x, -.02, place.y);
    vec3 side = normalize(vec3(p.z - uEye.z, 0., uEye.x - p.x));
    float g = sin(uTime * 1.3 + place.x * .5 + place.y * .3) * .09 + sin(uTime * 3.1 + place.x * 3.) * .025;
    p += side * (q.x + g * q.y * q.y * (1. + uRain)) * place.z; p.y += q.y * place.z;
    vUp = q.y; vAt = p; float n = floor(place.w); vUv = vec2((mod(n, 4.) + mix(.005, .995, look > .5 ? uv.x : 1. - uv.x)) / 4., (floor(n / 4.) + mix(.005, .99, uv.y)) / 2.);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const GRASS = /* glsl */ `
  varying vec2 vUv; varying vec3 vAt; varying float vUp; uniform sampler2D uMap; uniform float uSoftness, uCrown;
  void main() {
    vec4 t = texture2D(uMap, vUv, uSoftness); float d = length(vAt - uEye);
    float a = t.a * smoothstep(.0, .2, vUp) * (1. - smoothstep(.84, .9, vUp)) * smoothstep(.7, 2.6, d);
    if (a < .02) discard;
    vec3 c = t.rgb * t.rgb * vec3(.95, 1.1, .62);
    float back = pow(max(dot(normalize(vAt - uEye), uSun), 0.), 3.), shade = 1. - .75 * smoothstep(1.1, .4, length(vAt.xz) / max(uCrown, .02)) * step(.3, uCrown);
    c *= mix(.3, 1.15, vUp) * (uSoft * .7 + uSunColour * (.3 + back * 1.1) * shade);
    gl_FragColor = vec4(sqrt(air(c, vAt)) * a, a);
  }`;

const BITS_V = /* glsl */ `
  attribute vec4 seed; uniform float uScale, uSpan; varying float vOn; varying float vKind;
  void main() {
    vec3 p = position; vKind = seed.w; float s;
    if (seed.w > .5) { vOn = 1.; s = .32; } // The lights in the tree
    else { float t = uTime * (.05 + seed.x * .05) + seed.y; p = (fract(position + vec3(sin(t * 3. + seed.z * 9.) * .08, t * .22, cos(t * 2.3) * .06)) - vec3(.5, .0, .5)) * vec3(1.7, .8, 1.3) * uSpan; vOn = pow(max(sin(uTime * (1. + seed.x) + seed.y * 30.), 0.), 2.); s = uSpan * .006 * (.5 + seed.z); }
    vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(s * uScale / max(-v.z, .01), 0., 90.);
    vKind = seed.w > .5 ? 1. + seed.x : 0.;
  }`;
const BITS = /* glsl */ `
  varying float vOn, vKind; uniform float uLit;
  void main() {
    vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q), g = exp(-r * 5.) - .007; if (g <= 0.) discard;
    float on = vKind > .5 ? smoothstep(vKind - 1., vKind - .8, uLit) * (1.1 + .15 * sin(uTime * 2. + vKind * 40.)) : vOn * (.18 + uNight * .8) * (1. - uRain);
    gl_FragColor = vec4((vec3(1., .72, .34) * g + vec3(1., .95, .8) * exp(-r * 40.)) * on, 0.);
  }`;

const FALL_V = /* glsl */ `
  attribute vec4 seed; varying vec2 vUv; varying float vFace; varying vec3 vAt;
  void main() {
    float t = fract(uTime * (.035 + seed.x * .03) + seed.y), a = uTime * (1.2 + seed.z * 1.6) + seed.y * 40.;
    vec3 p = vec3((seed.x - .5) * 15. + sin(a * .5) * .9 + t * 2.5, mix(8.5, 0., t), (seed.z - .5) * 13. + cos(a * .4) * .8);
    vec3 x = vec3(cos(a), sin(a * .7) * .6, sin(a)), y = normalize(cross(x, vec3(.3, .4, 1.)));
    vFace = abs(sin(a)); p += (normalize(x) * position.x + y * (position.y - .5)) * .2; vAt = p; vUv = vec2(uv.x * .5, uv.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const FALL = /* glsl */ `
  varying vec2 vUv; varying float vFace; varying vec3 vAt; uniform sampler2D uMap; uniform float uFall;
  void main() { vec4 t = texture2D(uMap, vUv); if (t.a < .5 || uFall < .05) discard; gl_FragColor = vec4(sqrt(air(t.rgb * t.rgb * vec3(1.5, 1.05, .35) * (uSoft * .7 + uSunColour * (.3 + vFace)), vAt)), 0.); }`;

const RAYS = /* glsl */ `
  varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uFrom;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() { vec2 s = (uFrom - vUv) / 26. * .92, p = vUv + s * hash(gl_FragCoord.xy); float l = 0., w = 1.; for (int i = 0; i < 26; i++) { l += texture2D(uMap, p).a * w; w *= .955; p += s; } gl_FragColor = vec4(l / 15.); }`;
const LAST = /* glsl */ `
  varying vec2 vUv; uniform sampler2D uMap, uRays; uniform vec2 uScreen, uText; uniform float uShade;
  void main() {
    vec3 c = texture2D(uMap, vUv).rgb; c *= c;
    vec2 e = 1.5 / vec2(textureSize(uRays, 0)); float r = (texture2D(uRays, vUv + e).r + texture2D(uRays, vUv - e).r + texture2D(uRays, vUv + vec2(e.x, -e.y)).r + texture2D(uRays, vUv + vec2(-e.x, e.y)).r) * .25;
    c += uSunColour * r * .62;
    if (uRain > .01) for (int i = 0; i < 3; i++) { float f = float(i), z = 1. + f * .7; vec2 p = vec2((vUv.x + vUv.y * .06) * uScreen.x / uScreen.y, vUv.y) * vec2(58., 2.4) * z; float col = floor(p.x), k = hash(vec2(col, f)); p.y += uTime * (3.4 + k * 1.6) * (1.2 - f * .12) + k * 20.; float row = hash(vec2(col, floor(p.y) + f * 9.)), y = fract(p.y); c += uAir * .5 * uRain * step(.72, row) * smoothstep(.5, .0, abs(fract(p.x) - .5) * (4. + f)) * smoothstep(0., .1, y) * smoothstep(.42, .1, y) * (.75 - f * .2); }
    // Darker behind the words
    vec2 q = uText.x > .5 ? vec2(vUv.x * .95, (vUv.y - .48) * .85) : vec2((vUv.x - .5) * .35, vUv.y * 1.25);
    c *= 1. - uShade * exp(-dot(q, q) * 5.);
    vec2 v = vUv - .5; c *= 1. - .7 * smoothstep(.25, .95, dot(v, v) * 1.9);
    c = c * 1.12 * (1. + c * .1) / (1. + c * .5); c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1.1);
    c = sqrt(max(c, 0.)); c = mix(c, c * c * (3. - 2. * c), .5);
    gl_FragColor = vec4(c + (hash(gl_FragCoord.xy + fract(uTime) * 71.) - .5) * .028, 1.);
  }`;

const FLAT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }";

// The life of the tree. age: 0 the first stop, 4 the last, 5 the end.
// grown (m), distance, height of the eye, height looked at
const VIEW = [
  [-0.6, 0.0, 1.1, 0.62, 0], [0, 0.0, 0.62, 0.3, 0.01], [0.36, 0.06, 0.46, 0.2, 0.035], [1, 0.17, 0.52, 0.27, 0.09], [1.5, 0.95, 2.7, 0.6, 0.55],
  [2, 2.9, 7.6, 1.15, 1.65], [2.5, 5.2, 14, 1.4, 3.1], [3, 8.2, 21, 1.5, 4.4], [4, 13, 29, 1.6, 5.9], [5, 14.5, 35, 1.9, 6],
];
// top of the sky, air, soft light, sun, then: across, up, night, rain
const LIGHT: [number, string, string, string, string, number, number, number, number][] = [
  [-0.6, "#04070f", "#0d1624", "#28384f", "#33425c", -0.3, 0.34, 1, 0],
  [0.1, "#070d1b", "#1b2a40", "#33465f", "#4a5c7c", -0.3, 0.3, 0.8, 0],
  [1, "#33587e", "#d6a47c", "#84867e", "#f2a75e", 0.16, 0.2, 0, 0],
  [1.55, "#3f6f9e", "#d9cfae", "#9aa69c", "#ffd596", 0.2, 0.42, 0, 0],
  [2, "#33434c", "#8b9a9b", "#94a5a2", "#5f6c66", 0.2, 0.5, 0, 1],
  [2.45, "#28343f", "#6d7480", "#6d7986", "#7a6a5c", 0.22, 0.4, 0, 0.6],
  [3, "#03060f", "#0e1b31", "#2b4058", "#8fa6cc", 0.24, 0.36, 1, 0],
  [3.4, "#0d1734", "#4a4c69", "#48567a", "#a08896", 0.3, 0.3, 0.5, 0],
  [4, "#2f6ea8", "#dccba6", "#9fb0ae", "#ffcf90", 0.25, 0.3, 0, 0],
  [5, "#32507f", "#f2a564", "#93887e", "#ffa650", 0.21, 0.15, 0, 0],
];

/** The row that comes before this age (never the last one) */
const before = (rows: (readonly [number, ...unknown[]] | number[])[], age: number) => {
  let i = 0;
  while (i < rows.length - 2 && (rows[i + 1][0] as number) <= age) i++;
  return i;
};

type Loader = (name: string, colour: boolean, repeat?: boolean) => Promise<THREE.Texture>;

export async function createTree(load: Loader, lights: number) {
  const [bark, barkN, soil, soilN, leafMap, grassMap] = await Promise.all([load("tree/bark", false), load("tree/bark-n", false), load("tree/soil", false), load("tree/soil-n", false), load("tree/leaves", false, false), load("life/grass", false, false)]);
  const maps = [bark, barkN, soil, soilN, leafMap, grassMap], rnd = randomFrom(23), v3 = () => ({ value: new THREE.Vector3() }), num = (value = 0) => ({ value });
  const colour = () => ({ value: new THREE.Color() });
  const all = { uClear: num(1), uTime: num(), uGrown: num(), uNight: num(), uRain: num(), uSun: v3(), uSunColour: colour(), uAir: colour(), uSoft: colour(), uTop: colour(), uEye: v3(), uBack: { value: new THREE.Matrix4() }, uSeed: num(), uCrown: num(), uSoftness: num(), uScale: num(), uSpan: num(), uLit: num(), uFall: num(), uShade: num(), uScreen: { value: new THREE.Vector2(1, 1) }, uText: { value: new THREE.Vector2(1, 0) } };
  const paint = (vertex: string, fragment: string, more: THREE.ShaderMaterialParameters = {}, maps: Record<string, { value: unknown }> = {}) => new THREE.ShaderMaterial({ uniforms: { ...all, ...maps }, vertexShader: COMMON + WIND + vertex, fragmentShader: COMMON + fragment, ...more });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.03, 400);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, order: number, points = false) => { const o = points ? new THREE.Points(g, m) : new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; };

  const { wood, leaves, tips } = shapeTree();
  add(wood, paint(WOOD_V, WOOD, {}, { uMap: { value: bark }, uBump: { value: barkN } }), 0);
  add(leaves, paint(LEAF_V, LEAF, { side: THREE.DoubleSide }, { uMap: { value: leafMap } }), 1);
  add(new THREE.CircleGeometry(170, 48).rotateX(-Math.PI / 2), paint("varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", GROUND, {}, { uMap: { value: soil }, uBump: { value: soilN } }), 2);
  add(new THREE.PlaneGeometry(2, 2), paint(FLAT, SKY, { depthWrite: false, depthFunc: THREE.LessEqualDepth }), 3);

  // The seed, half in the soil
  const seed = add(new THREE.SphereGeometry(1, 40, 28), paint("varying vec3 vN, vAt; void main() { vN = normalize(normalMatrix * normal); vec4 p = modelMatrix * vec4(position * (1. + .1 * position.y * position.y), 1.); vAt = position; gl_Position = projectionMatrix * viewMatrix * p; }",
    "varying vec3 vN, vAt; uniform float uSeed; void main() { float a = atan(vAt.z, vAt.x), g = cloud(vec2(a * 3., vAt.y * 9.)), line = smoothstep(.09, .0, abs(vAt.x * .9 + (g - .5) * .3)); float rim = pow(1. - max(vN.z, 0.), 2.); vec3 c = mix(vec3(.10, .045, .02), vec3(.3, .15, .06), g) * (uSoft * 1.6 + max(vN.y, 0.) * .5); c += vec3(1., .5, .16) * uSeed * (line * 2.2 + rim * .55 + .1); gl_FragColor = vec4(sqrt(c), 0.); }"), 0);
  seed.rotation.set(0.5, 0.5, 1.05);

  // Far grass first, so that near grass covers it
  const plants = Array.from({ length: 2600 }, (_, i) => { const a = rnd() * 6.283, r = 1.25 + 42 * Math.pow(i / 2600, 1.5); return [Math.cos(a) * r, Math.sin(a) * r, (0.32 + rnd() * 0.36) * (1 + Math.min(r / 30, 0.6)), Math.floor(rnd() * 8)]; }).sort((a, b) => a[1] - b[1]);
  const grass = new THREE.InstancedBufferGeometry(), blade = new THREE.PlaneGeometry(1, 1, 1, 3).translate(0, 0.5, 0);
  grass.index = blade.index; grass.setAttribute("position", blade.getAttribute("position")); grass.setAttribute("uv", blade.getAttribute("uv"));
  grass.setAttribute("place", new THREE.InstancedBufferAttribute(new Float32Array(plants.flat()), 4)); grass.setAttribute("look", new THREE.InstancedBufferAttribute(Float32Array.from(plants, () => rnd()), 1));
  add(grass, paint(GRASS_V, GRASS, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }, { uMap: { value: grassMap } }), 4);

  // The places for the lights in the crown: tips near the front, well apart
  const anchors: THREE.Vector3[] = [], wish = [[-5, 6], [-3, 9], [1, 10.5], [4, 8.6], [5.6, 5.6], [1.6, 6.2]];
  const crowd = (t: THREE.Vector3) => anchors.reduce((n, a) => n + 9 / (0.4 + Math.hypot(a.x - t.x, (a.y - t.y) * 1.6)), 0);
  for (let i = 0; i < lights; i++) { const [x, y] = wish[i % wish.length]; anchors.push([...tips].filter((t) => !anchors.includes(t)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - a.z * 0.15 + crowd(a) - (Math.hypot(b.x - x, b.y - y) - b.z * 0.15 + crowd(b)))[0]); }
  const bits = new THREE.BufferGeometry(), where: number[] = [], seeds: number[] = [];
  for (let i = 0; i < 130; i++) { where.push(rnd(), rnd(), rnd()); seeds.push(rnd(), rnd(), rnd(), 0); }
  anchors.forEach((a, i) => { where.push(a.x, a.y - 0.25, a.z + 0.5); seeds.push(i / lights, 0, 0, 1); });
  bits.setAttribute("position", new THREE.Float32BufferAttribute(where, 3)); bits.setAttribute("seed", new THREE.Float32BufferAttribute(seeds, 4));
  add(bits, paint(BITS_V, BITS, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), 5, true);

  const falling = new THREE.InstancedBufferGeometry(), sheet = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  falling.index = sheet.index; falling.setAttribute("position", sheet.getAttribute("position")); falling.setAttribute("uv", sheet.getAttribute("uv"));
  falling.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: 200 }, () => rnd()), 4));
  const drops = add(falling, paint(FALL_V, FALL, { side: THREE.DoubleSide }, { uMap: { value: leafMap } }), 1);

  const picture = new THREE.WebGLRenderTarget(4, 4, { samples: 4 }), beams = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), from = { value: new THREE.Vector2() };
  const page = (fragment: string, more: Record<string, { value: unknown }>, common: boolean) => { const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...all, ...more }, vertexShader: FLAT, fragmentShader: (common ? COMMON : "") + fragment, depthTest: false, depthWrite: false })); m.frustumCulled = false; s.add(m); return s; };
  const rays = page(RAYS, { uMap: { value: picture.texture }, uFrom: from }, false), last = page(LAST, { uMap: { value: picture.texture }, uRays: { value: beams.texture } }, true);

  const curve = (age: number, n: number) => {
    const i = before(VIEW, age), get = (j: number) => Math.log(VIEW[j][n] + 0.02);
    const time = (j: number) => VIEW[j][0], a = time(i), b = time(i + 1), t = clamp((age - a) / (b - a));
    // A smooth way through all the places, without going past any of them
    const step = (get(i + 1) - get(i)) / (b - a), slope = (j: number) => { if (j <= 0 || j >= VIEW.length - 1) return 0; const l = (get(j) - get(j - 1)) / (time(j) - time(j - 1)), r = (get(j + 1) - get(j)) / (time(j + 1) - time(j)); return l * r <= 0 ? 0 : (2 * l * r) / (l + r); };
    const m0 = slope(i) * (b - a), m1 = slope(i + 1) * (b - a), d = step * (b - a), t2 = t * t, t3 = t2 * t;
    return Math.exp(get(i) + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * d + (t3 - t2) * m1) - 0.02;
  };
  const tint = LIGHT.map((l) => l.slice(1, 5).map((c) => { const x = new THREE.Color(); x.setStyle(c as string, THREE.LinearSRGBColorSpace); return new THREE.Color(x.r * x.r, x.g * x.g, x.b * x.b); }));
  const spot = new THREE.Vector3(), look = new THREE.Vector3();

  return {
    maps,
    scenes: [scene, rays, last],
    camera,
    /** Where each light is on the screen, from 0 to 1 */
    lights: () => anchors.map((a) => { spot.set(a.x, a.y - 0.25, a.z + 0.5).project(camera); return { x: spot.x * 0.5 + 0.5, y: 0.5 - spot.y * 0.5 }; }),
    render(renderer: THREE.WebGLRenderer, o: { age: number; w: number; h: number; time: number; quality: number; mouse: { x: number; y: number }; shade: number }) {
      const { age, w, h } = o, tall = w / h < 0.8, W = Math.round(w * o.quality), H = Math.round(h * o.quality);
      if (picture.width !== W || picture.height !== H) { picture.setSize(W, H); beams.setSize(Math.ceil(W / 3), Math.ceil(H / 3)); }
      const grown = Math.max(0, curve(age, 1)), wide = ramp(age, 1.4, 3), away = curve(age, 2) * (tall ? 1.12 + wide * 0.62 : 1), turn = -0.22 + age * 0.12 + o.mouse.x * 0.05;
      look.set(0, curve(age, 4), 0);
      camera.position.set(Math.sin(turn) * away, Math.max(0.05, curve(age, 3) * (1 + o.mouse.y * 0.08)), Math.cos(turn) * away);
      camera.aspect = w / h; camera.near = Math.max(0.03, away * 0.02); camera.far = 400;
      camera.lookAt(look); camera.updateProjectionMatrix();
      // The tree stands beside the words, or above them on a phone
      camera.projectionMatrix.elements[8] = tall ? 0 : -0.36 + ramp(age, 2.6, 4) * 0.05; camera.projectionMatrix.elements[9] = tall ? -0.3 : 0;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();

      const i = before(LIGHT, age), a = LIGHT[i], b = LIGHT[i + 1], t = ramp(age, a[0], b[0]), mix = (n: 5 | 6 | 7 | 8) => a[n] + (b[n] - a[n]) * t;
      [all.uTop, all.uAir, all.uSoft, all.uSunColour].forEach((c, n) => c.value.copy(tint[i][n]).lerp(tint[i + 1][n], t));
      all.uSoft.value.multiplyScalar(1.5); all.uSunColour.value.multiplyScalar(1.7);
      const across = mix(5) * (tall ? 0.45 : 1) - turn; all.uSun.value.set(Math.sin(across), mix(6), -Math.cos(across)).normalize();
      all.uNight.value = mix(7); all.uRain.value = mix(8); all.uTime.value = o.time % 900; all.uGrown.value = grown; all.uCrown.value = grown * 0.46;
      all.uEye.value.copy(camera.position); all.uBack.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
      all.uSeed.value = (1.05 + Math.sin(o.time * 1.7) * 0.22) * (1 - ramp(age, 0.45, 1)); all.uSoftness.value = 4.4 * (1 - ramp(age, 1.05, 1.8)); all.uSpan.value = away * 0.7; all.uScale.value = (H / 2) / Math.tan((camera.fov * Math.PI) / 360);
      all.uLit.value = ramp(age, 4.35, 4.9) * 1.2; all.uFall.value = ramp(age, 3.7, 4); drops.visible = age > 3.7; const sunk = ramp(age, 0.1, 0.7); seed.position.y = 0.006 - sunk * 0.022; seed.scale.set(0.0135, 0.022, 0.013).multiplyScalar(1 - sunk * 0.3); seed.visible = age < 1.4;
      all.uShade.value = o.shade; all.uClear.value = tall ? 1 / (1.12 + wide * 0.62) : 1; all.uScreen.value.set(w, h); all.uText.value.x = tall ? 0 : 1;
      spot.copy(all.uSun.value).multiplyScalar(300).add(camera.position).project(camera); from.value.set(spot.x * 0.5 + 0.5, spot.y * 0.5 + 0.5);
      renderer.setRenderTarget(picture); renderer.render(scene, camera);
      renderer.setRenderTarget(beams); renderer.render(rays, flat);
      renderer.setRenderTarget(null); renderer.render(last, flat);
    },
    dispose() { picture.dispose(); beams.dispose(); },
  };
}
