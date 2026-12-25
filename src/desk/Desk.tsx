"use client";

import { useProgress } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import type { Fonts } from "./textures";
import { CuttingMat, DeskTop, Light } from "./Surroundings";
import { Clip, Cutter, Eraser, Pencil, Spectacles, Stylus, TapeMeasure } from "./props/Tools";
import { MAT } from "./placement";

/** The mat lies slightly askew, as anything on a real desk does. */
export const MAT_TURN = 0.055;

const ON_MAT = MAT.thickness + 0.012;

/** Tools stay on the right and above the lanes. Nothing decorative may cover a deal. */
function Props() {
  return (
    <>
      <Stylus position={[6.7, ON_MAT + 0.17, -5.5]} rotation={[0, -1.12, 0]} />
      <Cutter position={[8.3, ON_MAT + 0.05, 1.05]} rotation={[0, 2.28, 0]} />
      <Pencil position={[7.7, 0.13, 3.3]} rotation={[0, 2.45, 0]} />
      <Eraser position={[-8.3, 0.17, 3.1]} rotation={[0, 0.9, 0]} />
      <Clip position={[-8.2, 0.03, -5]} rotation={[0, 0.5, 0]} />
      <Clip position={[-9.3, 0.03, -4.3]} rotation={[0, -0.8, 0]} />
      <Clip position={[9.9, 0.03, 3.2]} rotation={[0, 1.1, 0]} />
      <TapeMeasure position={[-8.5, 0.02, -0.9]} rotation={[0, 0.7, 0]} scale={19} />
      <Spectacles position={[9.6, 0.02, 5.6]} rotation={[0, -0.5, 0]} scale={17} />
    </>
  );
}

export function useStill(): boolean {
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  return still;
}

function useFonts(): Fonts | null {
  const [fonts, setFonts] = useState<Fonts | null>(null);
  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    const found = { text: style.getPropertyValue("--font-text"), number: style.getPropertyValue("--font-number") };
    Promise.all([document.fonts.load(`700 74px ${found.text}`), document.fonts.load(`500 54px ${found.number}`)])
      .catch(() => [])
      .then(() => setFonts(found));
  }, []);
  return fonts;
}

function Loaded({ onReady }: { onReady: () => void }) {
  const { active } = useProgress();
  useEffect(() => {
    if (!active) onReady();
  }, [active, onReady]);
  return null;
}

/** The whole desk, full screen. What lies on the mat and where the camera stands come from the page. */
export function Desk({ children, onReady, onLost }: { children: ReactNode; onReady: () => void; onLost: () => void }) {
  const fonts = useFonts();
  if (!fonts) return null;
  return (
    <Canvas
      flat
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ manual: true, near: 1, far: 90 }}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      aria-hidden="true"
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onLost);
        gl.domElement.addEventListener("webglcontextrestored", onReady);
      }}
    >
      <color attach="background" args={["#120b07"]} />
      <Suspense fallback={null}>
        <Light />
        <DeskTop />
        <group rotation={[0, MAT_TURN, 0]}>
          <CuttingMat fonts={fonts} />
          <Props />
          {children}
        </group>
        <Loaded onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
