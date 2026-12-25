"use client";

import { useProgress } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type ChromaticAberrationEffect } from "postprocessing";
import { Suspense, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Vector2 } from "three";
import type { SceneState } from "./state";
import { DEEP, Light, Sky } from "./Strips";

export function useStill(): boolean {
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  return still;
}

/** The strips have words printed on them, so they wait for the typeface. */
function useFontReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-text");
    Promise.all([document.fonts.load(`600 60px ${family}`), document.fonts.load(`700 46px ${family}`)])
      .catch(() => [])
      .then(() => setReady(true));
  }, []);
  return ready;
}

function Loaded({ onReady }: { onReady: () => void }) {
  const { active } = useProgress();
  useEffect(() => {
    if (!active) onReady();
  }, [active, onReady]);
  return null;
}

/** Glow on what is lit, contact shade, and a colour fringe for the moment someone lets go. */
function Lens({ state, light }: { state: RefObject<SceneState>; light: boolean }) {
  const fringe = useRef<ChromaticAberrationEffect>(null);
  const [offset] = useState(() => new Vector2(0, 0));
  useFrame(() => {
    const { shock } = state.current;
    fringe.current?.offset.set(shock * 0.007, shock * 0.003);
  });
  if (light) {
    return (
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <Bloom mipmapBlur luminanceThreshold={1} intensity={0.8} />
        <Vignette offset={0.2} darkness={0.55} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      </EffectComposer>
    );
  }
  return (
    <EffectComposer multisampling={4} enableNormalPass={false}>
      <N8AO halfRes aoRadius={0.6} distanceFalloff={0.7} intensity={2.4} color="#02100a" />
      <Bloom mipmapBlur luminanceThreshold={1} intensity={1.1} radius={0.7} />
      <ChromaticAberration ref={fringe} offset={offset} radialModulation={false} modulationOffset={0} />
      <Vignette offset={0.2} darkness={0.55} />
      <Noise premultiply opacity={0.35} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}

/** The canvas, the light and the lens. What stands in it comes from the page. */
export function Stage({
  children,
  state,
  light = false,
  onReady,
  onLost,
}: {
  children: ReactNode;
  state: RefObject<SceneState>;
  /** Phones: skip the costly lens effects. */
  light?: boolean;
  onReady: () => void;
  onLost: () => void;
}) {
  const ready = useFontReady();
  if (!ready) return null;
  return (
    <Canvas
      flat
      shadows="variance"
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ manual: true, near: 1, far: 160 }}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      aria-hidden="true"
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onLost);
        gl.domElement.addEventListener("webglcontextrestored", onReady);
      }}
    >
      <color attach="background" args={[DEEP]} />
      <Suspense fallback={null}>
        <Light />
        <Sky />
        {children}
        <Loaded onReady={onReady} />
        <Lens state={state} light={light} />
      </Suspense>
    </Canvas>
  );
}
