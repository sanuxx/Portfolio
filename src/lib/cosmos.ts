import * as THREE from "three";
import { clamp, ramp } from "./ease";
import { randomFrom } from "./random";

/* Before the road: the universe begins, a galaxy forms, and a star falls to Sri Lanka.
   The Earth is NASA satellite imagery (Blue Marble and Black Marble), in public/earth. */

/** Moments of the story, from 0 to 1. `road` is when the light hides the change to the road. */
export const moments = { strike: 0.765, road: 0.94 };

const rad = Math.PI / 180;
const LANKA = { lat: 7.87, lon: 80.77 };
/** The close-up photographs cover this many degrees around Sri Lanka */
const CLOSE = 24;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const direction = (lat: number, lon: number) => new THREE.Vector3(Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad));

const POINT = /* glsl */ `
  varying vec3 vHue; varying float vLight, vSoft;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.;
    float a = vSoft > .5 ? pow(max(0., 1. - d), 2.) : smoothstep(1., .1, d);
    gl_FragColor = vec4(vHue * vLight * a, 1.);
  }`;

export async function createCosmos(load: (path: string, colour: boolean) => Promise<THREE.Texture>) {
  const [day, night, clouds, closeDay, closeNight] = await Promise.all([load("earth/day", false), load("earth/night", false), load("earth/clouds", false), load("earth/lanka-day", false), load("earth/lanka-night", false)]);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 2000);
  const rnd = randomFrom(2005);
  const bell = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
  const u = { uBurst: { value: 0 }, uForm: { value: 0 }, uFade: { value: 0 }, uTime: { value: 0 }, uPx: { value: 900 } };

  // Everything there is: first one point, then a burst, then a spiral galaxy
  const COUNT = 62000, PUFFS = 420;
  const burst = new Float32Array(COUNT * 3), form = new Float32Array(COUNT * 3), hue = new Float32Array(COUNT * 3), kind = new Float32Array(COUNT * 3);
  const palette = ["#ffd9a0", "#fff4e2", "#a9c4ff", "#c3a4ff", "#ff9fb0", "#7fb4ff"].map((c) => new THREE.Color(c));
  for (let i = 0; i < COUNT; i++) {
    const puff = i < PUFFS;
    const a = rnd() * 6.283, y = rnd() * 2 - 1, flat = Math.sqrt(1 - y * y), speed = 0.25 + rnd() ** 0.6 * 0.95;
    burst.set([Math.cos(a) * flat * speed * 11, y * speed * 11, Math.sin(a) * flat * speed * 11], i * 3);
    const core = !puff && rnd() < 0.24, r = core ? Math.abs(bell()) * 2.3 : 0.9 + rnd() ** 0.8 * 9.4;
    const turn = core ? rnd() * 6.283 : Math.floor(rnd() * 4) * 1.5708 + (rnd() < 0.7 ? 0 : 0.6) + Math.log(r + 0.6) * 2.35 + bell() * (0.2 + 0.32 / r);
    const thick = core ? bell() * 1.1 * Math.exp(-r * 0.7) : bell() * 0.22;
    form.set([Math.cos(turn) * r + bell() * 0.25, thick, Math.sin(turn) * r + bell() * 0.25], i * 3);
    const c = palette[core ? Math.floor(rnd() * 2) : r < 3.5 ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 4)];
    hue.set([c.r, c.g, c.b], i * 3);
    kind.set([puff ? 0.9 + rnd() * 1.7 : 0.017 + rnd() ** 6 * 0.1, puff ? 1 : 0, rnd()], i * 3);
  }
  const all = new THREE.BufferGeometry();
  all.setAttribute("position", new THREE.BufferAttribute(form, 3));
  all.setAttribute("burst", new THREE.BufferAttribute(burst, 3));
  all.setAttribute("hue", new THREE.BufferAttribute(hue, 3));
  all.setAttribute("kind", new THREE.BufferAttribute(kind, 3));
  const galaxy = new THREE.Points(all, new THREE.ShaderMaterial({
    ...add, depthTest: false, uniforms: u, fragmentShader: POINT,
    vertexShader: /* glsl */ `
      attribute vec3 burst, hue, kind; uniform float uBurst, uForm, uFade, uTime, uPx; varying vec3 vHue; varying float vLight, vSoft;
      void main() {
        float own = clamp(uForm * 1.5 - kind.z * .5, 0., 1.); own = own * own * (3. - 2. * own);
        vec3 out1 = burst * (1. - exp(-uBurst * 3.2));
        out1 += sin(burst.yzx * 1.3 + uTime * .3 + kind.z * 6.) * .35 * uBurst;
        // Matter swirls as it gathers
        float spin = (1. - own) * 2.4 + uTime * .03;
        vec3 p = mix(out1, position, own);
        p.xz = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * p.xz;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        float far = max(.2, -mv.z);
        float size = kind.x * uPx * 1.2 / far;
        float hot = exp(-uBurst * 3.);
        vSoft = kind.y;
        vHue = mix(hue, vec3(1., .86, .66), hot);
        vLight = kind.y > .5 ? .05 * (.5 + uForm) * smoothstep(.05, .4, uBurst) : (.5 + .5 * sin(uTime * (1. + kind.z * 3.) + kind.z * 40.) * .4) * min(1., size / 1.4) * .95;
        vLight *= uFade * smoothstep(.2, 3., -mv.z);
        gl_PointSize = clamp(size, 1.3, kind.y > .5 ? 340. : 26.);
        gl_Position = projectionMatrix * mv;
      }`,
  }));
  galaxy.frustumCulled = false;
  galaxy.renderOrder = 1;
  scene.add(galaxy);

  // The other stars, which stay behind the Earth
  const STARS = 3200, sky = new Float32Array(STARS * 3), look = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    const a = rnd() * 6.283, y = rnd() * 2 - 1, f = Math.sqrt(1 - y * y);
    sky.set([Math.cos(a) * f * 900, y * 900, Math.sin(a) * f * 900], i * 3);
    look.set([1.3 + rnd() ** 6 * 3.2, 0.4 + rnd() ** 2 * 0.6, rnd()], i * 3);
  }
  const starry = new THREE.BufferGeometry();
  starry.setAttribute("position", new THREE.BufferAttribute(sky, 3));
  starry.setAttribute("look", new THREE.BufferAttribute(look, 3));
  const stars = new THREE.Points(starry, new THREE.ShaderMaterial({
    ...add, uniforms: { ...u, uShow: { value: 0 } }, fragmentShader: POINT,
    vertexShader: `attribute vec3 look; uniform float uShow, uPx, uTime; varying vec3 vHue; varying float vLight, vSoft;
      void main() { vSoft = 0.; vHue = mix(vec3(.75, .84, 1.), vec3(1., .88, .74), look.z); vLight = uShow * look.y * (.8 + .2 * sin(uTime * 2. + look.z * 50.)); gl_PointSize = look.x * uPx / 620.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  }));
  stars.frustumCulled = false;
  scene.add(stars);

  // Light without a shape: the first flash, the middle of the galaxy, the distant Earth and the head of the falling star
  const glow = () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...add, depthTest: false, uniforms: { uHue: { value: new THREE.Color() }, uLight: { value: 0 }, uSpikes: { value: 0 } },
      vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec2 vAt; uniform vec3 uHue; uniform float uLight, uSpikes;
        void main() {
          float d = length(vAt), edge = smoothstep(1., .3, d);
          float a = (.022 / (d * d + .012) * .55 + .16 * pow(max(0., 1. - d), 3.)) * edge;
          vec2 k = abs(vAt);
          a += uSpikes * edge * (exp(-k.y * 90.) * exp(-k.x * 5.) + exp(-k.x * 90.) * exp(-k.y * 5.)) * .8;
          vec3 c = uHue * a * uLight; gl_FragColor = vec4(c + max(0., a * uLight - .8) * .6, 1.);
        }`,
    }));
    m.renderOrder = 3;
    scene.add(m);
    return m;
  };
  const heart = glow(), dot = glow(), star = glow();
  const shine = (m: ReturnType<typeof glow>, light: number, size: number, colour?: string, spikes = 0) => {
    m.visible = light > 0.003;
    m.scale.setScalar(size);
    m.material.uniforms.uLight.value = light;
    m.material.uniforms.uSpikes.value = spikes;
    if (colour) m.material.uniforms.uHue.value.set(colour);
  };

  // Earth
  const place = direction(LANKA.lat, LANKA.lon);
  const e = { uDay: { value: day }, uNight: { value: night }, uClouds: { value: clouds }, uDay2: { value: closeDay }, uNight2: { value: closeNight }, uSun: { value: new THREE.Vector3(-1, 0.32, -0.1).normalize() }, uPlace: { value: place }, uGlow: { value: 0 }, uRing: { value: 0 }, uTime: u.uTime };
  const earth = new THREE.Group();
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 100), new THREE.ShaderMaterial({
    uniforms: e,
    vertexShader: "varying vec3 vAt, vN, vEye; void main() { vAt = position; vN = normalize(normalMatrix * position); vec4 mv = modelViewMatrix * vec4(position, 1.); vEye = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: /* glsl */ `
      varying vec3 vAt, vN, vEye; uniform sampler2D uDay, uNight, uClouds, uDay2, uNight2; uniform vec3 uSun, uPlace; uniform float uGlow, uRing, uTime;
      void main() {
        vec3 d = normalize(vAt), n = normalize(vN);
        vec2 deg = vec2(atan(d.x, d.z), asin(clamp(d.y, -1., 1.))) * 57.29578;
        vec2 at = deg / vec2(360., 180.) + .5;
        vec3 land = texture2D(uDay, at).rgb, lamps = texture2D(uNight, at).rgb;
        vec2 near = (deg - vec2(${LANKA.lon}, ${LANKA.lat})) / ${CLOSE.toFixed(1)} + .5, rim = smoothstep(.5, .38, abs(near - .5));
        float close = rim.x * rim.y;
        vec2 inside = clamp(near, 0., 1.);
        land = mix(land, texture2D(uDay2, inside).rgb, close);
        lamps = mix(lamps, texture2D(uNight2, inside).rgb, close);
        float cloud = texture2D(uClouds, at + vec2(uTime * .0006, 0.)).r;
        float sun = dot(n, uSun), lit = smoothstep(-.12, .4, sun);
        float water = smoothstep(.02, .16, land.b - land.r) * (1. - cloud);
        vec3 sunny = mix(land * 1.25, vec3(1.02), cloud * .92) * (.12 + 1.05 * max(0., sun));
        sunny *= mix(vec3(1.25, .72, .5), vec3(1.), smoothstep(0., .35, sun));
        sunny += vec3(1., .86, .65) * water * pow(max(0., dot(reflect(-uSun, n), vEye)), 24.) * .55;
        // Moonlight, so that the coast can be seen at night
        vec3 dark = mix(land * vec3(.24, .34, .56) * 1.15, vec3(.10, .13, .2), cloud * .6) * (.35 + .65 * max(0., dot(n, vEye)));
        dark += pow(max(lamps - .1, 0.), vec3(1.15)) * vec3(1.35, 1.05, .72) * 1.25 * (1. - cloud * .75);
        vec3 c = mix(dark, sunny, lit);
        // Air at the edge
        float edge = pow(1. - max(0., dot(n, vEye)), 3.2);
        c += vec3(.22, .48, 1.) * edge * (.18 + 1.1 * smoothstep(-.35, .5, sun));
        // The falling star lights the island and sends out rings
        float apart = acos(clamp(dot(d, uPlace), -1., 1.));
        c += (land * 3.2 + .07) * vec3(1., .82, .52) * uGlow * exp(-apart * apart * 60.);
        c += vec3(1., .9, .66) * uGlow * exp(-apart * 160.) * .7;
        for (float i = 0.; i < 3.; i++) {
          float r = uRing * .75 - i * .085;
          if (r > 0.) c += mix(vec3(.83, .94, .36), vec3(1., .8, .5), i * .5) * exp(-pow((apart - r) / (.004 + r * .02), 2.)) * .8 * (1. - uRing) * exp(-r * 2.);
        }
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  const air = new THREE.Mesh(new THREE.SphereGeometry(1.045, 96, 64), new THREE.ShaderMaterial({
    ...add, side: THREE.BackSide, uniforms: e,
    vertexShader: "varying vec3 vN, vEye; void main() { vN = normalize(normalMatrix * position); vec4 mv = modelViewMatrix * vec4(position, 1.); vEye = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vN, vEye; uniform vec3 uSun; void main() { float a = pow(clamp(-dot(vN, vEye) * 2.9, 0., 1.), 2.4); gl_FragColor = vec4(vec3(.25, .52, 1.) * a * (.14 + .95 * smoothstep(-.5, .6, dot(vN, uSun))), 1.); }",
  }));
  earth.add(globe, air);
  globe.renderOrder = air.renderOrder = 2;
  scene.add(earth);

  // The tail of the falling star
  const TAIL = 1500, tail = new Float32Array(TAIL * 3), seed = new Float32Array(TAIL * 3);
  for (let i = 0; i < TAIL; i++) seed.set([rnd() ** 1.7, bell(), bell()], i * 3);
  const streak = new THREE.BufferGeometry();
  streak.setAttribute("position", new THREE.BufferAttribute(tail, 3));
  streak.setAttribute("seed", new THREE.BufferAttribute(seed, 3));
  const path = { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, uGo: { value: 0 }, uLight: { value: 0 } };
  const trail = new THREE.Points(streak, new THREE.ShaderMaterial({
    ...add, depthTest: false, uniforms: { ...u, ...path }, fragmentShader: POINT,
    vertexShader: `attribute vec3 seed; uniform vec3 uA, uB, uC; uniform float uGo, uLight, uPx, uTime; varying vec3 vHue; varying float vLight, vSoft;
      void main() {
        float k = uGo - seed.x * .62 * min(1., uGo * 1.6), wide = .003 + seed.x * .055, m = 1. - k;
        vec3 p = uA * m * m + uB * 2. * m * k + uC * k * k;
        p += vec3(seed.yz, seed.y * seed.z) * wide * (1. + .3 * sin(uTime * 5. + seed.y * 30.));
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        vSoft = 1.; vHue = mix(vec3(1., .93, .78), mix(vec3(1., .55, .25), vec3(.55, .6, 1.), smoothstep(.4, 1., seed.x)), smoothstep(0., .45, seed.x));
        vLight = uLight * pow(1. - seed.x, 1.6) * .5 * step(0., k);
        gl_PointSize = max(1.5, (.045 * (1. - seed.x * .75)) * uPx * 1.2 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
  }));
  trail.frustumCulled = false;
  trail.renderOrder = 4;
  scene.add(trail);

  const spot = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  /** Prepares the picture for moment q */
  const pose = (q: number, w: number, h: number, time: number, density: number) => {
    const tall = h > w;
    if (camera.aspect !== w / h) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
    u.uTime.value = time;
    u.uPx.value = h * density;
    const bang = clamp((q - 0.035) / 0.2), form = clamp((q - 0.15) / 0.21), fly = ramp(q, 0.36, 0.56);
    u.uBurst.value = bang;
    u.uForm.value = form;
    u.uFade.value = (0.35 + 0.65 * ramp(q, 0.03, 0.1)) * (1 - ramp(q, 0.47, 0.57));
    galaxy.visible = q < 0.58;
    galaxy.position.set(fly * -3.2, mix(0, 1.6, fly), mix(tall ? -34 : -21, -1.5, fly * fly));
    galaxy.rotation.set(mix(0.5, 1.02, form) - fly * 0.35, q * 2.2, mix(0, 0.3, form));
    const flash = Math.exp(-(((bang - 0.09) / 0.1) ** 2));
    shine(heart, (0.8 + 0.2 * Math.sin(time * 3) - 0.62 * ramp(bang, 0.1, 0.35) + flash * 1.1 + form * 0.35) * (1 - ramp(q, 0.4, 0.5)), mix(0.9, 8, clamp(bang * 4)) + flash * 13, "#ffdcae");
    heart.position.copy(galaxy.position);
    stars.material.uniforms.uShow.value = ramp(q, 0.16, 0.4);
    stars.rotation.set(q * 0.25, q * -0.5, 0);

    // Earth: from a dot to a planet, then down towards the island
    const rest = tall ? 4.6 : 2.85, dive = clamp((q - moments.strike - 0.015) / (moments.road - moments.strike));
    const near = clamp((q - 0.44) / 0.21), way = 1 - (1 - near) ** 2;
    const reach = Math.exp(mix(Math.log(420), Math.log(rest), way));
    const distance = 1 + (reach - 1) * (1 - 0.9 * ramp(dive, 0, 0.86));
    earth.visible = q > 0.44;
    earth.position.set(0, 0, -distance);
    const settle = 1 - ramp(q, 0.46, 0.72);
    earth.rotation.set((LANKA.lat + 9 * (1 - ramp(dive, 0, 0.7))) * rad, -LANKA.lon * rad - settle * 1.7, 0);
    earth.updateMatrixWorld();
    spot.copy(place).applyMatrix4(earth.matrixWorld);
    shine(dot, 0.55 * ramp(q, 0.44, 0.49) * (1 - ramp(q, 0.48, 0.525)), distance * 0.06, "#8fc0ff");
    dot.position.copy(earth.position);

    // The star
    const go = clamp((q - 0.6) / (moments.strike - 0.6)) ** 1.35, after = clamp((q - moments.strike) / 0.1);
    a.set(tall ? 1.5 : 2.7, tall ? 2.6 : 1.75, -rest * 0.5);
    b.set(tall ? 0.7 : 1.15, tall ? 1.15 : 0.85, -rest * 0.52);
    path.uA.value.copy(a);
    path.uB.value.copy(b);
    path.uC.value.copy(spot);
    path.uGo.value = go;
    path.uLight.value = ramp(q, 0.6, 0.63) * (1 - ramp(after, 0, 0.55));
    trail.visible = path.uLight.value > 0.003;
    const m = 1 - go;
    star.position.set(0, 0, 0).addScaledVector(a, m * m).addScaledVector(b, 2 * m * go).addScaledVector(spot, go * go);
    const hit = Math.exp(-(((q - moments.strike - 0.006) / 0.014) ** 2));
    shine(star, ramp(q, 0.6, 0.625) * (0.75 + hit * 1.6 - ramp(after, 0.2, 1) * 0.3), (0.34 + hit * 0.6) * (1 - 0.8 * ramp(after, 0.1, 1)), "#ffe2b0", 0.9);
    e.uGlow.value = ramp(go, 0.55, 1) ** 2 * (0.55 + 0.5 * hit);
    e.uRing.value = after;
  };
  return { scene, camera, pose, maps: [day, night, clouds, closeDay, closeNight] };
}
