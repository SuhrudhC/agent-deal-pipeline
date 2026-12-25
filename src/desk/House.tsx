"use client";

import { useTexture } from "@react-three/drei";
import { useMemo } from "react";
import { Color, CylinderGeometry, ExtrudeGeometry, MeshStandardMaterial, Path, RepeatWrapping, SRGBColorSpace, Shape, SphereGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TABLE } from "./placement";

function trace<T extends Path>(path: T, inset: number): T {
  const w = TABLE.blockWidth / 2 - 0.02 - inset;
  const base = -TABLE.blockDepth / 2 + 0.02 + inset;
  const eaves = TABLE.blockDepth * 0.1;
  const peak = TABLE.blockDepth / 2 - 0.02 - inset * 1.35;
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
    color: "/desk/cork-color.webp",
    normal: "/desk/cork-normal.webp",
    height: "/desk/cork-height.webp",
  });
  return useMemo(() => {
    // The rounded edge grows outward from the outline on both sides, so draw the rim thinner by that much.
    const round = 0.032;
    const rimShape = trace(new Shape(), round);
    rimShape.holes.push(trace(new Path(), 0.09 - round));
    const rim = new ExtrudeGeometry(rimShape, {
      depth: TABLE.blockHeight - round * 2,
      bevelSize: round,
      bevelThickness: round,
      bevelSegments: 6,
    });
    rim.translate(0, 0, round);
    const floor = new ExtrudeGeometry(trace(new Shape(), 0.06), { depth: TABLE.blockHeight * 0.28, bevelEnabled: false });
    const geometry = mergeGeometries([rim, floor]);
    geometry.rotateX(-Math.PI / 2);
    for (const texture of [color, normal, height]) {
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.repeat.set(0.8, 0.8);
      texture.anisotropy = 8;
    }
    color.colorSpace = SRGBColorSpace;
    const materials = [1.45, 1.32, 1.55].map(
      (bright) => new MeshStandardMaterial({ map: color, normalMap: normal, bumpMap: height, bumpScale: 3, color: new Color(bright, bright * 1.02, bright * 1.08), roughness: 0.92, envMapIntensity: 0.7 }),
    );
    return { geometry, materials };
  }, [color, normal, height]);
}

const HEAD = new SphereGeometry(0.075, 24, 18);
const NEEDLE = new CylinderGeometry(0.009, 0.006, 0.3, 8);

/** A map pin stuck in a deal that needs a hand. Red only when a contract date is late. */
export function Pin({ late }: { late: boolean }) {
  return (
    <group position={[0.17, TABLE.blockHeight + 0.1, 0.08]} rotation={[0.18, 0, -0.28]}>
      <mesh geometry={NEEDLE} castShadow>
        <meshStandardMaterial color="#cfd2d4" metalness={1} roughness={0.25} />
      </mesh>
      <mesh geometry={HEAD} position={[0, 0.17, 0]} castShadow>
        <meshPhysicalMaterial color={late ? "#c3241b" : "#ffc02e"} roughness={0.22} clearcoat={1} clearcoatRoughness={0.1} />
      </mesh>
    </group>
  );
}
