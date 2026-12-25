"use client";

import { Environment, Lightformer, useTexture } from "@react-three/drei";
import { DepthOfField, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ExtrudeGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Shape,
  Vector3,
  type SpotLight,
  type Texture,
} from "three";
import { type DepthOfFieldEffect, ToneMappingMode } from "postprocessing";
import { MAT, limitEdge, tableEdge } from "./placement";
import { matGrain, matPrint, windowLight, type Fonts } from "./textures";

const SUN = 5.4;
const ROOM = 0.95;

/**
 * Late sun through a window: one warm, low, patterned key light and a soft cool room.
 * `dusk` runs from 0 to 1. At 1 the sun is nearly gone.
 */
export function Light({ dusk }: { dusk?: (() => number) | undefined }) {
  const sun = useRef<SpotLight>(null);
  useFrame(({ scene }) => {
    if (!dusk || !sun.current) return;
    const dark = dusk();
    sun.current.intensity = SUN * (1 - dark * 0.55);
    scene.environmentIntensity = ROOM * (1 - dark * 0.6);
  });
  const pattern = useMemo(windowLight, []);
  useLayoutEffect(() => {
    const light = sun.current;
    if (!light) return;
    light.target.position.set(0.5, 0, -0.5);
    light.target.updateMatrixWorld();
  }, []);
  return (
    <>
      <spotLight
        ref={sun}
        position={[-15, 14.5, -11]}
        angle={0.5}
        penumbra={0.35}
        decay={0}
        intensity={SUN}
        color="#fff0de"
        map={pattern}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={8}
        shadow-camera-far={44}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-radius={5}
        shadow-blurSamples={16}
      />
      <Environment frames={1} resolution={128} environmentIntensity={ROOM}>
        <color attach="background" args={["#4a423c"]} />
        <Lightformer form="rect" intensity={5} color="#fff3e4" position={[-6, 5, -4]} scale={[6, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#cfe0ff" position={[7, 6, 3]} scale={[8, 4, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.8} color="#fff0e0" position={[0, 8, 0]} scale={[10, 10, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}

function tiled(texture: Texture, x: number, y: number, colour = false) {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(x, y);
  texture.anisotropy = 12;
  if (colour) texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** An oak desk that ends where the ruler reaches twice the limit. */
export function DeskTop() {
  const { color, normal, rough } = useTexture({
    color: "/desk/oak-color.webp",
    normal: "/desk/oak-normal.webp",
    rough: "/desk/oak-rough.webp",
  });
  useMemo(() => {
    for (const texture of [color, normal, rough]) {
      tiled(texture, 0.085, 0.085, texture === color);
      texture.rotation = Math.PI / 2;
    }
  }, [color, normal, rough]);
  const floor = useMemo(() => {
    const boards = color.clone();
    boards.repeat.set(9, 6);
    boards.rotation = 0;
    return boards;
  }, [color]);
  const top = useMemo(() => {
    const outline = new Shape();
    outline.moveTo(-40, -(tableEdge + 0.62));
    outline.lineTo(40, -(tableEdge + 0.62));
    outline.lineTo(40, 40);
    outline.lineTo(-40, 40);
    outline.closePath();
    const geometry = new ExtrudeGeometry(outline, { depth: 0.9, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 4 });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, -0.98, 0);
    return geometry;
  }, []);
  return (
    <>
      <mesh geometry={top} receiveShadow castShadow>
        <meshStandardMaterial map={color} normalMap={normal} roughnessMap={rough} color="#f3e4d6" roughness={0.95} envMapIntensity={0.7} />
      </mesh>
      <mesh position={[0, -9, 20]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[120, 70]} />
        <meshStandardMaterial map={floor} color="#6b4a34" roughness={1} envMapIntensity={0.35} />
      </mesh>
    </>
  );
}

export function CuttingMat({ fonts }: { fonts: Fonts }) {
  const print = useMemo(() => matPrint(fonts), [fonts]);
  const grain = useMemo(() => tiled(matGrain(), 9, 7), []);
  const width = MAT.right - MAT.left;
  const depth = limitEdge - MAT.top;
  const { slab, face } = useMemo(() => {
    const radius = 0.32;
    const outline = new Shape();
    outline.moveTo(0, 0);
    outline.lineTo(width, 0);
    outline.lineTo(width, depth - radius);
    outline.quadraticCurveTo(width, depth, width - radius, depth);
    outline.lineTo(radius, depth);
    outline.quadraticCurveTo(0, depth, 0, depth - radius);
    outline.closePath();
    const slab = new ExtrudeGeometry(outline, { depth: MAT.thickness - 0.02, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
    const face = new ExtrudeGeometry(outline, { depth: 0.001, bevelEnabled: false });
    const uv = face.getAttribute("uv");
    for (let index = 0; index < uv.count; index++) uv.setXY(index, uv.getX(index) / width, uv.getY(index) / depth);
    for (const geometry of [slab, face]) geometry.rotateX(-Math.PI / 2);
    return { slab, face };
  }, [width, depth]);
  return (
    <group position={[MAT.left, 0.011, limitEdge]}>
      <mesh geometry={slab} castShadow receiveShadow>
        <meshStandardMaterial color="#123c2b" roughness={0.7} />
      </mesh>
      <mesh geometry={face} position={[0, MAT.thickness - 0.01, 0]} receiveShadow>
        <meshPhysicalMaterial map={print} bumpMap={grain} bumpScale={0.6} roughness={0.62} sheen={0.25} sheenColor="#9fe0bf" />
      </mesh>
    </group>
  );
}

/**
 * Lens and film: contact shade, soft focus away from the subject, a warm grade.
 * Focus is pulled, not cut, when the subject changes. Small screens skip the costly parts.
 */
export function Lens({ focus, range, still, light = false }: { focus: () => Vector3; range: () => number; still: boolean; light?: boolean }) {
  const blur = useRef<DepthOfFieldEffect>(null);
  const [first] = useState(() => ({ target: focus().clone(), range: range() }));
  useFrame(({ invalidate }, delta) => {
    const effect = blur.current;
    if (!effect?.target) return;
    const step = still ? 1 : Math.min(delta * 5, 1);
    const wanted = focus();
    const material = effect.cocMaterial;
    const gap = range() - material.worldFocusRange;
    if (effect.target.distanceTo(wanted) > 0.01 || Math.abs(gap) > 0.02) invalidate();
    effect.target.lerp(wanted, step);
    material.worldFocusRange += gap * step;
  });
  if (light) {
    return (
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <Vignette offset={0.22} darkness={0.5} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      </EffectComposer>
    );
  }
  return (
    <EffectComposer multisampling={4} enableNormalPass={false}>
      <N8AO halfRes aoRadius={0.55} distanceFalloff={0.7} intensity={2.2} color="#2a170b" />
      <DepthOfField ref={blur} target={first.target} worldFocusRange={first.range} bokehScale={3} resolutionScale={0.6} />
      <Vignette offset={0.22} darkness={0.5} />
      <Noise premultiply opacity={0.16} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}
