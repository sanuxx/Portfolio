import * as THREE from "three/webgpu";
import { WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import { OIDNDenoiser } from "three-gpu-pathtracer/webgpu";
import { initUNetFromURL } from "oidn-webgpu";
import { studio } from "./kit.js";
import { scenes } from "./scenes.js";
import { car, film, wetGround } from "./car.js";

window.start = async (width, height) => {
  const renderer = new THREE.WebGPURenderer({ antialias: false });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  await renderer.init();
  document.body.append(renderer.domElement);
  const tracer = new WebGPUPathTracer(renderer);
  tracer.maxBounces = 10;
  tracer.dynamicLowRes = false;
  tracer.fadeDuration = 0;
  tracer.targetFrameTime = 90;
  tracer.setDenoiser(new OIDNDenoiser({ initUNetFromURL, auxWeightsUrl: "/weights.tza" }));
  tracer.clampIndirect = 6;
  const environment = studio();
  const settle = async (scene, view, samples) => {
    const camera = new THREE.PerspectiveCamera(view.fov, width / height, 0.1, 200);
    camera.position.set(...view.from);
    camera.lookAt(...view.at);
    // Widescreen: move the subject right, so text has the left side.
    if (view.shift) camera.setViewOffset(width, height, -view.shift * width, 0, width, height);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);
    tracer.maxSamples = samples;
    const t = performance.now();
    await tracer.setScene(scene, camera);
    await new Promise((resolve) => {
      const tick = () => {
        tracer.renderSample();
        if (tracer.complete) resolve();
        else requestAnimationFrame(tick);
      };
      tick();
    });
    return Math.round((performance.now() - t) / 1000);
  };
  window.draw = (name, samples, wide) => {
    const scene = new THREE.Scene();
    scene.environment = environment;
    scene.background = new THREE.Color("#ffffff");
    const view = scenes[name](scene);
    return settle(scene, wide ? { ...view, shift: 0.19 } : { ...view, ...view.tall }, samples);
  };
  window.shoot = (shot, light, samples) => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#000000");
    scene.add(car(), wetGround());
    const lights = film[shot].lights;
    for (const name of light === "all" ? Object.keys(lights) : [light]) scene.add(...lights[name]());
    return settle(scene, film[shot].camera, samples);
  };
  window.shots = Object.fromEntries(Object.entries(film).map(([k, v]) => [k, Object.keys(v.lights)]));
};
