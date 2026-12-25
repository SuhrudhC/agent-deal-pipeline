"use client";

import { RoundedBox, useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import { matGrain } from "../textures";
import { CatmullRomCurve3, ExtrudeGeometry, Mesh, Shape, TubeGeometry, Vector3 } from "three";
import type { ThreeElements } from "@react-three/fiber";

type Placing = Pick<ThreeElements["group"], "position" | "rotation" | "scale">;

/** Six-sided green pencil lying on its side, point first along +x. */
export function Pencil(props: Placing) {
  const lie: [number, number, number] = [0, 0, -Math.PI / 2];
  return (
    <group {...props}>
      <mesh rotation={lie} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.13, 4.4, 6]} />
        <meshPhysicalMaterial color="#1f5d3c" roughness={0.35} clearcoat={0.7} clearcoatRoughness={0.25} flatShading />
      </mesh>
      <mesh position={[2.52, 0, 0]} rotation={lie} castShadow>
        <cylinderGeometry args={[0.045, 0.128, 0.64, 20]} />
        <meshStandardMaterial color="#e2b985" roughness={0.85} />
      </mesh>
      <mesh position={[2.92, 0, 0]} rotation={lie} castShadow>
        <coneGeometry args={[0.046, 0.17, 16]} />
        <meshStandardMaterial color="#23201e" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[-2.3, 0, 0]} rotation={lie} castShadow>
        <cylinderGeometry args={[0.136, 0.136, 0.3, 24]} />
        <meshStandardMaterial color="#d8b46a" roughness={0.28} metalness={0.9} />
      </mesh>
      <mesh position={[-2.55, 0, 0]} rotation={lie} castShadow>
        <cylinderGeometry args={[0.12, 0.128, 0.24, 24]} />
        <meshStandardMaterial color="#c9705f" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** A smooth cream pen. */
export function Stylus(props: Placing) {
  const worn = useMemo(matGrain, []);
  const lie: [number, number, number] = [0, 0, -Math.PI / 2];
  return (
    <group {...props}>
      <mesh rotation={lie} castShadow receiveShadow>
        <capsuleGeometry args={[0.17, 4.2, 12, 32]} />
        <meshPhysicalMaterial color="#efe0c6" bumpMap={worn} bumpScale={0.5} roughnessMap={worn} roughness={0.8} clearcoat={0.35} clearcoatRoughness={0.4} />
      </mesh>
      <mesh position={[2.55, 0, 0]} rotation={lie} castShadow>
        <coneGeometry args={[0.155, 0.75, 32]} />
        <meshPhysicalMaterial color="#e6d3b4" roughness={0.45} clearcoat={0.3} />
      </mesh>
      <mesh position={[2.95, 0, 0]} rotation={lie}>
        <coneGeometry args={[0.03, 0.12, 12]} />
        <meshStandardMaterial color="#b9b3a8" roughness={0.3} metalness={0.8} />
      </mesh>
      <mesh position={[-0.9, 0.165, 0]} castShadow>
        <boxGeometry args={[0.62, 0.05, 0.1]} />
        <meshStandardMaterial color="#d6c2a2" roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Snap-off knife, for the mat it lies on. */
export function Cutter(props: Placing) {
  const worn = useMemo(matGrain, []);
  const { body, blade } = useMemo(() => {
    const outline = new Shape();
    outline.moveTo(-2, -0.27);
    outline.lineTo(1.75, -0.27);
    outline.lineTo(2.1, -0.16);
    outline.lineTo(2.1, 0.16);
    outline.lineTo(1.75, 0.27);
    outline.lineTo(-1.8, 0.27);
    outline.quadraticCurveTo(-2.15, 0.25, -2.15, 0);
    outline.quadraticCurveTo(-2.15, -0.25, -2, -0.27);
    const channel = new Shape();
    channel.moveTo(-1.2, -0.1);
    channel.lineTo(1.85, -0.1);
    channel.lineTo(1.85, 0.1);
    channel.lineTo(-1.2, 0.1);
    channel.closePath();
    outline.holes.push(channel);
    const body = new ExtrudeGeometry(outline, { depth: 0.2, bevelSize: 0.045, bevelThickness: 0.045, bevelSegments: 4 });
    const edge = new Shape();
    edge.moveTo(-1.15, -0.1);
    edge.lineTo(2.78, -0.1);
    edge.lineTo(2.55, 0.1);
    edge.lineTo(-1.15, 0.1);
    edge.closePath();
    const blade = new ExtrudeGeometry(edge, { depth: 0.02, bevelEnabled: false });
    for (const geometry of [body, blade]) geometry.rotateX(-Math.PI / 2);
    return { body, blade };
  }, []);
  return (
    <group {...props}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial color="#d98a40" bumpMap={worn} bumpScale={0.7} roughnessMap={worn} roughness={0.75} clearcoat={0.4} clearcoatRoughness={0.3} />
      </mesh>
      <mesh geometry={blade} position={[0, 0.13, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#c9cdd0" roughness={0.24} metalness={1} />
      </mesh>
      {Array.from({ length: 9 }, (_, index) => (
        <mesh key={index} position={[-0.75 + index * 0.38, 0.153, 0]} rotation={[0, 0.42, 0]}>
          <boxGeometry args={[0.012, 0.004, 0.2]} />
          <meshStandardMaterial color="#6e7376" metalness={0.8} roughness={0.5} />
        </mesh>
      ))}
      <RoundedBox args={[0.62, 0.16, 0.3]} radius={0.05} position={[0.1, 0.27, 0]} castShadow>
        <meshStandardMaterial color="#2b2926" roughness={0.6} />
      </RoundedBox>
      {[-0.18, -0.09, 0, 0.09, 0.18].map((at) => (
        <mesh key={at} position={[0.1 + at, 0.355, 0]}>
          <boxGeometry args={[0.03, 0.03, 0.24]} />
          <meshStandardMaterial color="#45413c" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export function Clip({ tint = "#d9d4c8", ...props }: Placing & { tint?: string }) {
  const wire = useMemo(() => {
    const points = [
      [0.1, 0.42], [0.1, -0.32], [0, -0.44], [-0.1, -0.32], [-0.1, 0.4], [0.02, 0.56], [0.17, 0.42], [0.17, -0.42], [0.02, -0.6], [-0.17, -0.42], [-0.17, 0.26],
    ].map(([x, z]) => new Vector3(x, 0, z));
    return new TubeGeometry(new CatmullRomCurve3(points, false, "catmullrom", 0.35), 120, 0.021, 10);
  }, []);
  return (
    <group {...props}>
      <mesh geometry={wire} castShadow>
        <meshStandardMaterial color={tint} metalness={1} roughness={0.22} />
      </mesh>
    </group>
  );
}

export function Eraser(props: Placing) {
  return (
    <group {...props}>
      <RoundedBox args={[1, 0.3, 0.5]} radius={0.09} smoothness={5} castShadow receiveShadow>
        <meshStandardMaterial color="#e9e3d8" roughness={0.95} />
      </RoundedBox>
      <RoundedBox args={[0.58, 0.32, 0.52]} radius={0.03} position={[-0.23, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#23513c" roughness={0.75} />
      </RoundedBox>
    </group>
  );
}

function Scan({ url, ...props }: Placing & { url: string }) {
  const { scene } = useGLTF(url, false, true);
  const model = useMemo(() => {
    const copy = scene.clone();
    copy.traverse((part) => {
      if (part instanceof Mesh) part.castShadow = part.receiveShadow = true;
    });
    return copy;
  }, [scene]);
  return (
    <group {...props}>
      <primitive object={model} />
    </group>
  );
}

export const TapeMeasure = (props: Placing) => <Scan url="/desk/tape.glb" {...props} />;
export const Spectacles = (props: Placing) => <Scan url="/desk/spectacles.glb" {...props} />;
