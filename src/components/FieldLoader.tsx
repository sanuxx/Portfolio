"use client";
import dynamic from "next/dynamic";
import type { Profile } from "@/content/types";
import { Component, useEffect, useState } from "react";

const ParticleField = dynamic(() => import("./ParticleField"), { ssr: false });

/** If 3D fails for any reason, the page simply carries on without it. */
class Quiet extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Without facets, only the particle network is shown. */
export function FieldLoader({ facets }: { facets?: Profile["facets"] }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return;
    gl.getExtension("WEBGL_lose_context")?.loseContext(); // Only a test. Frees it for the real one.
    // Text first: the 3D code loads once the browser has finished the page itself.
    const start = () => setReady(true);
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(start, { timeout: 1200 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(start, 300);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="field" aria-hidden="true">
      <div className="field-dark" />
      {ready && <Quiet><ParticleField facets={facets} /></Quiet>}
    </div>
  );
}
