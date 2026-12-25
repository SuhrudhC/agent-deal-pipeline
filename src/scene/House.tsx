"use client";

import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { easing } from "maath";
import { memo, useEffect, useMemo, useRef, type RefObject } from "react";
import {
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  type Group,
  MeshStandardMaterial,
  Path,
  RepeatWrapping,
  SRGBColorSpace,
  Shape,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { onStrip } from "./bend";
import { STRIP, slideOf, type Placed } from "./placement";
import type { SceneState } from "./state";

function trace<T extends Path>(path: T, inset: number): T {
  const w = STRIP.houseWidth / 2 - 0.015 - inset;
  const base = -STRIP.houseDepth / 2 + 0.015 + inset;
  const eaves = STRIP.houseDepth * 0.1;
  const peak = STRIP.houseDepth / 2 - 0.015 - inset * 1.35;
  path.moveTo(-w, base);
  path.lineTo(w, base);
  path.lineTo(w, eaves);
  path.lineTo(0, peak);
  path.lineTo(-w, eaves);
  path.closePath();
  return path;
}

/** A shallow cork dish cut in the outline of a house: a raised rim around a sunken floor. */
export function useHouse() {
  const { color, normal, height } = useTexture({
    color: "/scene/cork-color.webp",
    normal: "/scene/cork-normal.webp",
    height: "/scene/cork-height.webp",
  });
  return useMemo(() => {
    // The rounded edge grows outward from the outline on both sides, so draw the rim thinner by that much.
    const round = 0.028;
    const rimShape = trace(new Shape(), round);
    rimShape.holes.push(trace(new Path(), 0.08 - round));
    const rim = new ExtrudeGeometry(rimShape, {
      depth: STRIP.houseHeight - round * 2,
      bevelSize: round,
      bevelThickness: round,
      bevelSegments: 6,
    });
    rim.translate(0, 0, round);
    const floor = new ExtrudeGeometry(trace(new Shape(), 0.05), { depth: STRIP.houseHeight * 0.28, bevelEnabled: false });
    const geometry = mergeGeometries([rim, floor]);
    geometry.rotateX(-Math.PI / 2);
    for (const texture of [color, normal, height]) {
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.repeat.set(0.8, 0.8);
      texture.anisotropy = 8;
    }
    color.colorSpace = SRGBColorSpace;
    const materials = [1.7, 1.55, 1.85].map(
      (bright) =>
        new MeshStandardMaterial({
          map: color,
          normalMap: normal,
          bumpMap: height,
          bumpScale: 3,
          color: new Color(bright, bright * 1.02, bright * 1.06),
          roughness: 0.9,
        }),
    );
    const dimmed = materials[0]!.clone();
    dimmed.color.multiplyScalar(0.28);
    return { geometry, materials, dimmed };
  }, [color, normal, height]);
}

const HEAD = new SphereGeometry(0.075, 24, 18);
const NEEDLE = new CylinderGeometry(0.009, 0.006, 0.3, 8);

/** A map pin stuck in a deal that needs a hand. Red only when a contract date is late. */
function Pin({ late }: { late: boolean }) {
  return (
    <group position={[0.15, STRIP.houseHeight + 0.09, 0.08]} rotation={[0.18, 0, -0.28]}>
      <mesh geometry={NEEDLE} castShadow>
        <meshStandardMaterial color="#cfd2d4" metalness={1} roughness={0.25} />
      </mesh>
      <mesh geometry={HEAD} position={[0, 0.17, 0]} castShadow>
        <meshPhysicalMaterial color={late ? "#d92b20" : "#ffc21a"} roughness={0.22} clearcoat={1} clearcoatRoughness={0.1} />
      </mesh>
    </group>
  );
}

export type PinKind = "late" | "flag" | null;

/** Past the limit a house hangs a little crooked. */
const crooked = (placed: Placed) =>
  (Math.sin(placed.x * 12.9 + placed.s * 4.1) > 0 ? 1 : -1) * Math.min(Math.max(0, placed.used - 1), 1) * 0.3;

interface HouseProps {
  placed: Placed;
  model: ReturnType<typeof useHouse>;
  shade: number;
  pin: PinKind;
  raised: boolean;
  /** The page is talking about other deals. */
  dim?: boolean;
  /** It starts at the top of the strip and slides to its place, so the first thing seen is time passing. */
  enter: boolean;
  still: boolean;
  state: RefObject<SceneState>;
  /** Where the group it stands in is, across the strips. */
  origin?: number;
}

/** Redraws only for its own changes, so pointing at one deal does not touch the other thirty. */
export const House = memo(function House({ placed, model, shade, pin, raised, dim = false, enter, still, state, origin = 0 }: HouseProps) {
  const body = useRef<Group>(null);
  const invalidate = useThree((three) => three.invalidate);
  const goal = {
    s: placed.s,
    x: placed.x,
    up: placed.level * STRIP.houseHeight,
    turn: crooked(placed),
    lift: raised ? 0.24 : 0,
  };
  const now = useRef(enter && !still ? { ...goal, s: slideOf(0) - 2.4, turn: 0 } : { ...goal });
  const target = useRef(goal);
  useEffect(() => {
    target.current = goal;
    invalidate();
  });

  useFrame((_, delta) => {
    const block = body.current;
    if (!block) return;
    const at = now.current;
    const to = target.current;
    const climbing = at.s - to.s;
    let moving = false;
    for (const key of ["s", "x", "up", "turn", "lift"] as const) {
      if (still) at[key] = to[key];
      else moving = easing.damp(at, key, to[key], key === "lift" ? 0.12 : 0.34, Math.min(delta, 1 / 20)) || moving;
    }
    // Reaching the seller lifts it clear of its neighbours on the way back up.
    const hop = climbing > 0.6 ? Math.min((climbing - 0.6) * 0.35, 0.8) : 0;
    const { y, z, angle } = onStrip(at.s, at.up + at.lift + hop + 0.006, state.current.curl);
    block.position.set(at.x - origin, y, z);
    block.rotation.set(angle, 0, 0);
    block.children[0]!.rotation.y = at.turn;
    if (moving) invalidate();
  });

  return (
    <group ref={body}>
      <group>
        <mesh geometry={model.geometry} material={dim ? model.dimmed : model.materials[shade % 3]!} castShadow receiveShadow />
        {pin && !dim && <Pin late={pin === "late"} />}
      </group>
    </group>
  );
});
