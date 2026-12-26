"use client";
import { invalidate, useThree } from "@react-three/fiber";
import { type Ref, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { site } from "@/content/site";
import type { Profile } from "@/content/types";
import { createReveal } from "./revealPortrait";

/* Curved glass panels around the portrait. Labels are decorative here:
   the same destinations are real links elsewhere on the page. */

const RADIUS = 1.95;
const HEIGHT = 0.7;
const ARC = 0.74;
const TW = 640;
const TH = Math.round((TW * HEIGHT) / (RADIUS * ARC));

type Draw = (c: CanvasRenderingContext2D) => void;

const label = (title: string, text: string, accent: string, font: string): Draw => (c) => {
  const g = c.createLinearGradient(0, 0, TW, TH);
  g.addColorStop(0, "rgba(255,255,255,.93)");
  g.addColorStop(1, "rgba(238,237,233,.8)");
  c.fillStyle = g;
  c.fillRect(0, 0, TW, TH);
  c.fillStyle = accent;
  c.beginPath();
  c.roundRect(48, TH / 2 - 50, 100, 100, 30);
  c.fill();
  c.strokeStyle = "#151514";
  c.lineWidth = 7;
  c.beginPath();
  c.arc(98, TH / 2, 21, 0, Math.PI * 2);
  c.moveTo(98, TH / 2 - 6);
  c.lineTo(98, TH / 2 + 6);
  c.stroke();
  c.fillStyle = "#151514";
  c.font = `500 66px ${font}`;
  c.fillText(title, 178, TH / 2 + 2);
  c.fillStyle = "#55534f";
  c.font = `400 38px ${font}`;
  c.fillText(text, 180, TH / 2 + 54);
};

const ground = (c: CanvasRenderingContext2D, top: string, bottom: string) => {
  const g = c.createLinearGradient(0, 0, 0, TH);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(0, 0, TW, TH);
};

const network: Draw = (c) => {
  ground(c, "#2a2a28", "#0f0f0e");
  const columns = [2, 3, 3, 2].map((n, l) => Array.from({ length: n }, (_, i) => [110 + l * 140, TH / 2 + (i - (n - 1) / 2) * 92]));
  c.strokeStyle = "#8d8b86";
  c.lineWidth = 3;
  c.beginPath();
  columns.slice(0, -1).forEach((col, l) => col.forEach(([x, y]) => columns[l + 1].forEach(([x2, y2]) => {
    c.moveTo(x, y);
    c.lineTo(x2, y2);
  })));
  c.stroke();
  c.fillStyle = "#faf9f7";
  columns.flat().forEach(([x, y]) => {
    c.beginPath();
    c.arc(x, y, 17, 0, Math.PI * 2);
    c.fill();
  });
};

const code: Draw = (c) => {
  ground(c, "#f4f3f0", "#dcdad4");
  const lines = [[0, 210], [1, 300], [2, 240], [2, 330], [1, 150], [0, 90]];
  lines.forEach(([indent, w], i) => {
    c.fillStyle = i === 2 ? "#8468d8" : "#1b1b19";
    c.beginPath();
    c.roundRect(70 + indent * 48, 52 + i * 37, w, 15, 7);
    c.fill();
  });
};

const blocks: Draw = (c) => {
  ground(c, "#e9e8e4", "#c9c7c1");
  const parts: [number, number, number, number, string][] = [
    [60, 44, 520, 58, "#1b1b19"], [60, 116, 160, 72, "#77756f"], [240, 116, 160, 72, "#faf9f7"], [420, 116, 160, 72, "#77756f"], [60, 202, 520, 58, "#1b1b19"],
  ];
  parts.forEach(([x, y, w, h, fill]) => {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, w, h, 14);
    c.fill();
  });
};

const blank: Draw = (c) => ground(c, "rgba(236,234,229,.85)", "rgba(222,220,214,.35)");

function texture(draw: Draw) {
  const canvas = document.createElement("canvas");
  canvas.width = TW;
  canvas.height = TH;
  const c = canvas.getContext("2d")!;
  c.beginPath();
  c.roundRect(3, 3, TW - 6, TH - 6, 52);
  c.save();
  c.clip();
  draw(c);
  c.restore();
  c.beginPath();
  c.roundRect(3, 3, TW - 6, TH - 6, 52);
  c.strokeStyle = "rgba(255,255,255,.95)";
  c.lineWidth = 5;
  c.stroke();
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Must match .hero-portrait in globals.css, which shows until this is ready. */
const PORTRAIT_HEIGHT = 3.2;

export function Orbit({ ref, facets }: { ref: Ref<THREE.Group>; facets: Profile["facets"] }) {
  const outer = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);
  const person = useRef<THREE.Mesh>(null);
  const { gl, scene, camera } = useThree();
  const [assets, setAssets] = useState<{ photo: THREE.Texture; reveal: Awaited<ReturnType<typeof createReveal>> } | null>(null);
  useImperativeHandle(ref, () => outer.current!);

  useEffect(() => {
    let live = true;
    Promise.all([new THREE.TextureLoader().loadAsync(site.portrait.src), document.fonts.ready])
      .then(async ([photo]) => {
        photo.colorSpace = THREE.SRGBColorSpace;
        photo.anisotropy = 8;
        const reveal = await createReveal(photo);
        if (live) return setAssets({ photo, reveal });
        photo.dispose();
        reveal.dispose();
      })
      .catch(() => {}); // The plain image underneath stays visible.
    return () => {
      live = false;
    };
  }, []);

  const panels = useMemo(() => {
    if (!assets) return [];
    const font = getComputedStyle(document.body).fontFamily;
    const [ai, research, prototyping, architecture] = facets.map((f, i) => label(f.title, f.text, site.accents[i], font));
    // Angle in degrees (0 faces the visitor), height, picture. The face stays clear.
    const layout: [number, number, Draw][] = [
      [-49, 0.58, ai], [-25, -0.6, research], [43, 0.34, prototyping], [28, -0.72, architecture],
      [-74, -0.24, network], [100, -0.98, network], [-112, 1.1, code],
      [118, 1.15, blocks], [-140, 0.3, blank], [150, 0.4, blank],
    ];
    return layout.map(([deg, y, draw]) => {
      const angle = (deg * Math.PI) / 180;
      return {
        y,
        order: Math.abs(deg) > 90 ? 0 : 2 + Math.cos(angle),
        geometry: new THREE.CylinderGeometry(RADIUS, RADIUS, HEIGHT, 24, 1, true, angle - ARC / 2, ARC),
        map: texture(draw),
      };
    });
  }, [assets, facets]);

  useEffect(() => {
    if (!assets) return;
    outer.current!.userData.turn = (y: number, x: number, face: number) => {
      ring.current?.rotation.set(x, y, -0.05);
      if (person.current) person.current.rotation.y = face;
    };
    // Turns a point on screen (in scene units) into a place on the portrait.
    outer.current!.userData.dive = (code: number, panels: number) => {
      assets.reveal.dive(code);
      ring.current!.visible = panels > 0.01;
      ring.current!.children.forEach((p) => (((p as THREE.Mesh).material as THREE.Material).opacity = panels));
    };
    outer.current!.userData.paint = (x: number, y: number, time: number, delta: number) => {
      const { position, scale } = outer.current!;
      const across = (x - position.x) / scale.x / ((PORTRAIT_HEIGHT * site.portrait.width) / site.portrait.height);
      const down = (position.y - y) / scale.y / PORTRAIT_HEIGHT;
      assets.reveal.paint(across + 0.5, down + 0.5, time, delta);
    };
    // Shown once the graphics card is ready for it. Until then the plain portrait stays.
    const group = outer.current!;
    let live = true;
    group.userData.preparing = true;
    gl.compileAsync(group, camera, scene).then(() => {
      if (!live) return;
      group.userData.preparing = false;
      document.documentElement.dataset.scene = "ready";
      invalidate();
    });
    return () => {
      live = false;
      delete document.documentElement.dataset.scene;
      assets.photo.dispose();
      assets.reveal.dispose();
      panels.forEach((p) => {
        p.geometry.dispose();
        p.map.dispose();
      });
    };
  }, [assets, panels, gl, scene, camera]);

  const { width, height } = site.portrait;
  return (
    <group ref={outer}>
      {assets && (
        <mesh ref={person} renderOrder={1}>
          <planeGeometry args={[(PORTRAIT_HEIGHT * width) / height, PORTRAIT_HEIGHT]} />
          <primitive object={assets.reveal.material} attach="material" />
        </mesh>
      )}
      <group ref={ring} rotation={[0.08, 0, -0.05]}>
        {panels.map((p, i) => (
          <mesh key={i} geometry={p.geometry} position-y={p.y} renderOrder={p.order}>
            <meshBasicMaterial map={p.map} transparent side={THREE.DoubleSide} depthWrite={false} depthTest={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
