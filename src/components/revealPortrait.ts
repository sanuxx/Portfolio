import * as THREE from "three";

/* The portrait with a second layer beneath it: the same picture written in
   code characters. The pointer wipes one away to show the other. */

const GLYPHS = " .:-=+*{}<>/#01";
const MASK_W = 148;
const MASK_H = 120;
const BRUSH = 33;
/** Code layer pixels per photo pixel. Extra, because the camera dives into it. */
const SHARP = 3;

/** Written in short slices, so the page can answer in between. */
async function writeInCode(image: HTMLImageElement) {
  const w = image.naturalWidth;
  const h = image.naturalHeight;
  const read = document.createElement("canvas");
  read.width = w;
  read.height = h;
  const r = read.getContext("2d", { willReadFrequently: true })!;
  r.drawImage(image, 0, 0);
  const px = r.getImageData(0, 0, w, h).data;

  const canvas = document.createElement("canvas");
  canvas.width = w * SHARP;
  canvas.height = h * SHARP;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.font = `700 ${10 * SHARP}px ui-monospace, Consolas, monospace`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const step = 8;
  let slice = performance.now();
  for (let y = 4, row = 0; y < h; y += step, row++) {
    if (performance.now() - slice > 8) {
      await new Promise((ok) => setTimeout(ok));
      slice = performance.now();
    }
    for (let x = 4, col = 0; x < w; x += step, col++) {
      const i = (y * w + x) * 4;
      if (px[i + 3] < 60) continue;
      const light = px[i] / 255;
      const spread = ((row * 7 + col * 13) % 3) - 1;
      const glyph = GLYPHS[Math.max(1, Math.min(GLYPHS.length - 1, Math.round(light * (GLYPHS.length - 1)) + spread))];
      c.fillStyle = `rgba(${light > 0.62 ? "255,255,255" : "212,240,92"},${Math.min(1, 0.12 + light * 1.5)})`;
      c.fillText(glyph, x * SHARP, y * SHARP);
    }
  }
  // Turned the right way up beforehand, so sending it to the graphics card does not hold up the page.
  const t = new THREE.Texture(await createImageBitmap(canvas, { imageOrientation: "flipY" }));
  t.flipY = false;
  t.needsUpdate = true;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export async function createReveal(photo: THREE.Texture<HTMLImageElement>) {
  const code = await writeInCode(photo.image);
  const canvas = document.createElement("canvas");
  canvas.width = MASK_W;
  canvas.height = MASK_H;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, MASK_W, MASK_H);
  const mask = new THREE.CanvasTexture(canvas);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uPhoto: { value: photo }, uCode: { value: code }, uMask: { value: mask }, uTime: { value: 0 }, uDive: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D uPhoto, uCode, uMask;
      uniform float uTime, uDive;
      varying vec2 vUv;
      void main() {
        vec4 photo = texture2D(uPhoto, vUv);
        vec2 q = vUv * vec2(9.0, 7.0);
        float ripple = sin(q.x * 2.1 + uTime * 1.3 + sin(q.y * 1.7)) * sin(q.y * 2.6 - uTime) * 0.09;
        float m = texture2D(uMask, vUv).r + ripple;
        // During the dive the code spreads outwards from the eyes.
        m += uDive * 2.6 - distance(vUv * vec2(1.23, 1.0), vec2(0.58, 0.7)) * 1.5 * step(0.001, uDive);
        float shown = smoothstep(0.34, 0.37, m);
        float rim = smoothstep(0.27, 0.33, m) - shown;
        vec3 color = mix(photo.rgb, texture2D(uCode, vUv).rgb, shown);
        color = mix(color, vec3(0.65, 0.87, 0.11), max(rim, 0.0));
        gl_FragColor = vec4(color, photo.a);
        #include <colorspace_fragment>
      }
    `,
  });

  let last: [number, number] | null = null;
  return {
    material,
    /** x and y run from 0 to 1 across the portrait, from its top left. */
    paint(x: number, y: number, time: number, delta: number) {
      c.globalCompositeOperation = "source-over";
      c.fillStyle = `rgba(0,0,0,${Math.min(1, delta * 1.9)})`;
      c.fillRect(0, 0, MASK_W, MASK_H);
      const to: [number, number] = [x * MASK_W, y * MASK_H];
      const from = last ?? to;
      const moved = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const inside = x > -0.1 && x < 1.1 && y > -0.1 && y < 1.1;
      if (inside) {
        c.globalCompositeOperation = "lighten";
        const dabs = Math.max(1, Math.min(14, Math.ceil(moved / 5)));
        for (let i = 1; i <= dabs; i++) {
          const px = from[0] + ((to[0] - from[0]) * i) / dabs;
          const py = from[1] + ((to[1] - from[1]) * i) / dabs;
          const g = c.createRadialGradient(px, py, 0, px, py, BRUSH);
          g.addColorStop(0, "#fff");
          g.addColorStop(1, "#000");
          c.fillStyle = g;
          c.fillRect(px - BRUSH, py - BRUSH, BRUSH * 2, BRUSH * 2);
        }
      }
      last = to;
      mask.needsUpdate = true;
      material.uniforms.uTime.value = time;
    },
    dive(amount: number) {
      material.uniforms.uDive.value = amount;
    },
    dispose() {
      code.dispose();
      mask.dispose();
      material.dispose();
    },
  };
}
