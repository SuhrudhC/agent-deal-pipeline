"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { animate } from "animejs";
import { memo, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { AdditiveBlending, BackSide, Color, type Fog, type Group, ShaderMaterial } from "three";
import { LIVE_STAGES, STAGE_LABEL } from "@/domain/stages";
import { bendable } from "./bend";
import { STRIP, laneCentre } from "./placement";
import { SPLAY, type SceneState } from "./state";
import { matGrain, stripPrint } from "./textures";

export const DEEP = "#04110c";

/** A line of light that runs along the edge of a strip. */
function lightLine() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { head: { value: -1 }, strength: { value: 0 }, color: { value: new Color("#ffd866") } },
    vertexShader: `varying float along; void main() { along = 1.0 - uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying float along; uniform float head; uniform float strength; uniform vec3 color;
      void main() {
        float behind = along - head;
        float glow = smoothstep(0.3, 0.0, behind) * smoothstep(-0.012, 0.0, behind);
        gl_FragColor = vec4(mix(color, vec3(1.0, 0.98, 0.9), glow) * glow * strength * 3.2, glow * strength);
      }`,
  });
}

/** Sends light up strips when their numbers change. A number that has not been seen yet does nothing. */
export type Pulses = Readonly<Record<number, number>>;

/** Five strips cut from one mat, one for each stage, bent over the same drum. */
export const Strips = memo(function Strips({
  state,
  pulses,
  still,
  names = true,
  children,
}: {
  state: RefObject<SceneState>;
  pulses: Pulses;
  still: boolean;
  /** Print the stage names. Off where the page labels the strips itself. */
  names?: boolean;
  children?: (lane: number) => ReactNode;
}) {
  const invalidate = useThree((three) => three.invalidate);
  const { body, line } = useMemo(
    () => ({ body: bendable(STRIP.width, STRIP.thickness, 0.05), line: bendable(0.055, 0.03, 0.005) }),
    [],
  );
  const parts = useMemo(() => {
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-text");
    const grain = matGrain();
    return LIVE_STAGES.map((stage, lane) => ({
      print: stripPrint(names ? STAGE_LABEL[stage] : null, family, lane),
      grain,
      light: lightLine(),
    }));
  }, [names]);
  const lanes = useRef<(Group | null)[]>([]);
  const seen = useRef(pulses);

  useEffect(() => {
    const before = seen.current;
    seen.current = pulses;
    if (still) return;
    for (const lane of LIVE_STAGES.keys()) {
      if ((pulses[lane] ?? 0) === (before[lane] ?? 0)) continue;
      const { head, strength } = parts[lane]!.light.uniforms as Record<"head" | "strength", { value: number }>;
      strength.value = 1;
      animate(head, { value: [1, -0.4], duration: 1500, ease: "inOut(2)", onUpdate: () => invalidate() });
    }
  }, [pulses, parts, still, invalidate]);

  useFrame(() => {
    const { curl, splay } = state.current;
    body.bendTo(curl);
    line.bendTo(curl);
    lanes.current.forEach((lane, index) => {
      const [z, y] = SPLAY[index]!;
      lane?.position.set(laneCentre(index), y * splay, z * splay);
    });
  }, -3);

  return LIVE_STAGES.map((stage, lane) => (
    <group
      key={stage}
      ref={(group) => {
        lanes.current[lane] = group;
      }}
    >
      <mesh geometry={body.geometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          attach="material-0"
          map={parts[lane]!.print}
          bumpMap={parts[lane]!.grain}
          bumpScale={0.8}
          roughness={0.5}
          sheen={0.5}
          sheenColor="#7be0ad"
        />
        <meshStandardMaterial attach="material-1" color="#5fd3a0" roughness={0.4} />
      </mesh>
      <mesh geometry={line.geometry} material={parts[lane]!.light} position={[-STRIP.width / 2 + 0.05, 0.02, 0]} />
      {children?.(lane)}
    </group>
  ));
});

/** One warm key light from the side, a cool rim from behind, and dark everywhere else. */
export function Light() {
  const fog = useRef<Fog>(null);
  // The dark begins just behind the strips, however far back the camera has to stand.
  useFrame(({ camera }) => {
    if (!fog.current) return;
    const distance = camera.position.length();
    fog.current.near = distance - 5;
    fog.current.far = distance + 17;
  });
  return (
    <>
      <fog ref={fog} attach="fog" args={[DEEP, 20, 42]} />
      <spotLight
        position={[15, 14, 5]}
        angle={0.5}
        penumbra={1}
        decay={0}
        intensity={4.4}
        color="#fff1d8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={8}
        shadow-camera-far={46}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
        shadow-radius={5}
        shadow-blurSamples={14}
      />
      <directionalLight position={[-9, 7, -10]} intensity={2.6} color="#7ff0c0" />
      <Environment frames={1} resolution={64} environmentIntensity={0.3}>
        <color attach="background" args={["#0d2a1e"]} />
        <Lightformer form="rect" intensity={3} color="#eafff2" position={[-6, 5, 4]} scale={[6, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1} color="#ffe9c4" position={[6, 6, 3]} scale={[8, 4, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}

const SKY = new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  fog: false,
  uniforms: { deep: { value: new Color(DEEP) }, haze: { value: new Color("#0f4a33") } },
  vertexShader: `varying vec4 place; void main() { place = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = place; }`,
  fragmentShader: `varying vec4 place; uniform vec3 deep; uniform vec3 haze;
    void main() {
      vec2 at = place.xy / place.w;
      float glow = smoothstep(1.7, 0.0, distance(at, vec2(0.75, 0.2)));
      gl_FragColor = vec4(mix(deep, haze, glow * glow * 0.75), 1.0);
    }`,
});

/** Green haze behind the strips, brightest where the light comes from. */
export function Sky() {
  return (
    <mesh material={SKY} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[70, 24, 16]} />
    </mesh>
  );
}
