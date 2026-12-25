"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ExtrudeGeometry, MeshStandardMaterial, MirroredRepeatWrapping, RepeatWrapping, Shape, Vector3, type Mesh } from "three";
import { ReasonIcon } from "@/ui/icons";
import { fitCamera } from "./camera";
import type { MatDealView } from "./MatPanel";
import { TABLE, depthOf, limitEdge, placeDeals, tableEdge, type Placed } from "./placement";
import { corkTexture, matTexture, woodTexture } from "./textures";

const MAT_THICKNESS = 0.09;
const SLIDE_MS = 650;
const ENTRY_MS = 900;
const STAGGER_MS = 25;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

/** A thick cork block cut in the outline of a house. */
function houseGeometry() {
  const { blockWidth: w, blockDepth: d, blockHeight } = TABLE;
  const outline = new Shape();
  outline.moveTo(-w / 2 + 0.03, -d / 2 + 0.03);
  outline.lineTo(w / 2 - 0.03, -d / 2 + 0.03);
  outline.lineTo(w / 2 - 0.03, d * 0.12);
  outline.lineTo(0, d / 2 - 0.02);
  outline.lineTo(-w / 2 + 0.03, d * 0.12);
  outline.closePath();
  const geometry = new ExtrudeGeometry(outline, {
    depth: blockHeight - 0.05,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 2,
  });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/** Past the limit a block sits on wood, lower than the mat, and starts to turn. */
function restingPose({ x, z, level, used }: Placed) {
  const onWood = used > 1;
  const slip = Math.max(0, used - 0.5);
  const lean = (Math.sin(x * 12.9 + z * 4.1) > 0 ? 1 : -1) * Math.min(slip / 1.5, 1) * 0.21;
  const y = (onWood ? 0 : MAT_THICKNESS) + level * TABLE.blockHeight + 0.025;
  return { x, y, z, turn: lean, tip: used >= 2 ? 0.17 : 0 };
}

interface BlockProps {
  placed: Placed;
  geometry: ExtrudeGeometry;
  material: MeshStandardMaterial;
  raised: boolean;
  entryDelay: number | null;
  still: boolean;
}

function Block({ placed, geometry, material, raised, entryDelay, still }: BlockProps) {
  const mesh = useRef<Mesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const pose = restingPose(placed);
  const target = useRef(pose);
  const move = useRef<{ from: typeof pose; start: number | null; length: number; delay: number } | null>(null);
  const lift = useRef(0);

  useLayoutEffect(() => {
    const block = mesh.current;
    if (!block) return;
    target.current = pose;
    const first = block.userData.settled !== true;
    block.userData.settled = true;
    if (still || (first && entryDelay === null)) {
      block.position.set(pose.x, pose.y, pose.z);
      block.rotation.set(pose.tip, pose.turn, 0);
    } else {
      const from = first
        ? { ...pose, z: depthOf(0), turn: 0, tip: 0 }
        : { x: block.position.x, y: block.position.y, z: block.position.z, turn: block.rotation.y, tip: block.rotation.x };
      if (first) block.position.set(from.x, from.y, from.z);
      move.current = { from, start: null, length: first ? ENTRY_MS : SLIDE_MS, delay: first ? (entryDelay ?? 0) : 0 };
    }
    invalidate();
    // The pose is rebuilt every render; these four numbers are what it is made of.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed.x, placed.z, placed.level, placed.used]);

  useEffect(() => invalidate(), [raised, invalidate]);

  useFrame(({ clock }, delta) => {
    const block = mesh.current;
    if (!block) return;
    const { x, y, z, turn, tip } = target.current;
    let baseY = y;
    const current = move.current;
    if (current) {
      const now = clock.elapsedTime * 1000;
      current.start ??= now;
      const t = Math.min(Math.max((now - current.start - current.delay) / current.length, 0), 1);
      const eased = easeOut(t);
      const mix = (a: number, b: number) => a + (b - a) * eased;
      const rescued = current.from.z - z > 0.5;
      block.position.x = mix(current.from.x, x);
      block.position.z = mix(current.from.z, z);
      block.rotation.set(mix(current.from.tip, tip), mix(current.from.turn, turn), 0);
      baseY = mix(current.from.y, y) + (rescued ? Math.sin(Math.PI * t) * 0.9 : 0);
      if (t === 1) move.current = null;
      invalidate();
    }
    const wanted = raised ? 0.15 : 0;
    const gap = wanted - lift.current;
    lift.current = still || Math.abs(gap) < 0.002 ? wanted : lift.current + gap * Math.min(delta * 18, 1);
    if (lift.current !== wanted) invalidate();
    block.position.y = baseY + lift.current;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} castShadow receiveShadow />;
}

function Table({ fonts }: { fonts: { text: string; number: string } }) {
  const mat = useMemo(() => matTexture(fonts), [fonts]);
  const wood = useMemo(() => {
    const texture = woodTexture();
    texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
    texture.repeat.set(2.2, 1.4);
    return texture;
  }, []);
  const width = TABLE.matRight - TABLE.matLeft;
  const depth = limitEdge - TABLE.matTop;
  return (
    <>
      <mesh position={[0, -0.3, tableEdge + 0.35 - 20]} receiveShadow>
        <boxGeometry args={[60, 0.6, 40]} />
        <meshStandardMaterial map={wood} roughness={0.72} />
      </mesh>
      <mesh position={[(TABLE.matLeft + TABLE.matRight) / 2, MAT_THICKNESS / 2, (TABLE.matTop + limitEdge) / 2]} castShadow receiveShadow>
        <boxGeometry args={[width, MAT_THICKNESS, depth]} />
        <meshStandardMaterial attach="material-0" color="#174733" />
        <meshStandardMaterial attach="material-1" color="#174733" />
        <meshStandardMaterial attach="material-2" map={mat} roughness={0.82} />
        <meshStandardMaterial attach="material-3" color="#174733" />
        <meshStandardMaterial attach="material-4" color="#c99612" />
        <meshStandardMaterial attach="material-5" color="#174733" />
      </mesh>
    </>
  );
}

/** Bars of a window, out of view. They only exist to throw soft light and shade across the table. */
function Window() {
  const bars: [x: number, z: number, wide: number, deep: number][] = [
    [-7.6, -7.2, 0.5, 9],
    [-4.6, -7.2, 0.5, 9],
    [-6, -9.4, 9, 0.5],
    [-6, -5.4, 9, 0.5],
  ];
  return bars.map(([x, z, wide, deep]) => (
    <mesh key={`${x},${z}`} position={[x, 5.4, z]} castShadow>
      <boxGeometry args={[wide, 0.1, deep]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} />
    </mesh>
  ));
}

function Lights() {
  const light = useRef<import("three").DirectionalLight>(null);
  useLayoutEffect(() => {
    if (light.current) light.current.shadow.intensity = 0.42;
  }, []);
  return (
    <>
      <hemisphereLight args={["#dfeaff", "#6b4a33", 1.15]} />
      <directionalLight
        ref={light}
        position={[-12, 9, -7]}
        intensity={4.1}
        color="#ffe2b8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-far={50}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />
    </>
  );
}

function Pose({ aspect }: { aspect: number }) {
  const { camera, invalidate } = useThree();
  useLayoutEffect(() => {
    const fitted = fitCamera(aspect);
    camera.position.copy(fitted.position);
    camera.quaternion.copy(fitted.quaternion);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, aspect]);
  return null;
}

const NAME = { width: 128, height: 38, offset: 38 };
const OPEN_NAME_WIDTH = 224;

/** Names go under a block, or over it when that spot is taken. No room at all means hover to read. */
function nameSides(spots: { id: string; left: number; top: number }[], width: number) {
  const taken: { left: number; top: number }[] = [];
  const sides = new Map<string, "below" | "above">();
  for (const { id, left, top } of spots.toSorted((a, b) => a.left - b.left)) {
    if (left < NAME.width / 2 || left > width - NAME.width / 2) continue;
    for (const side of ["below", "above"] as const) {
      const box = { left, top: top + (side === "below" ? NAME.offset : -NAME.offset) };
      const clash = taken.some(
        (other) => Math.abs(other.left - box.left) < NAME.width && Math.abs(other.top - box.top) < NAME.height,
      );
      if (clash) continue;
      taken.push(box);
      sides.set(id, side);
      break;
    }
  }
  return sides;
}

const ENTERED = "slipmat-entered";

/** The mat in 3D, with a real link over every block so it works by keyboard and screen reader. */
export default function MatScene({
  deals,
  selected,
  size,
  onReady,
}: {
  deals: MatDealView[];
  selected: string | null;
  size: { width: number; height: number };
  onReady: () => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [enter] = useState(() => !still && sessionStorage.getItem(ENTERED) === null);
  const [fonts, setFonts] = useState<{ text: string; number: string } | null>(null);
  useEffect(() => {
    sessionStorage.setItem(ENTERED, "yes");
    const style = getComputedStyle(document.documentElement);
    const found = { text: style.getPropertyValue("--font-text"), number: style.getPropertyValue("--font-number") };
    Promise.all([document.fonts.load(`800 58px ${found.text}`), document.fonts.load(`500 34px ${found.number}`)])
      .catch(() => [])
      .then(() => setFonts(found));
  }, []);

  const geometry = useMemo(houseGeometry, []);
  const materials = useMemo(() => {
    const cork = corkTexture();
    cork.wrapS = cork.wrapT = RepeatWrapping;
    return ["#ffffff", "#f3e2cf", "#ffeeda"].map(
      (color) => new MeshStandardMaterial({ map: cork, bumpMap: cork, bumpScale: 1.4, roughness: 0.95, color }),
    );
  }, []);

  const placed = useMemo(() => placeDeals(deals), [deals]);
  const aspect = size.width / size.height;
  const camera = useMemo(() => fitCamera(aspect), [aspect]);
  const byId = new Map(deals.map((deal) => [deal.id, deal]));
  const onScreen = (entry: Placed) => {
    const { x, y, z } = restingPose(entry);
    const seen = new Vector3(x, y + TABLE.blockHeight, z).project(camera);
    return { left: ((seen.x + 1) / 2) * size.width, top: ((1 - seen.y) / 2) * size.height };
  };
  const spots = new Map(placed.map((entry) => [entry.id, onScreen(entry)]));
  const labels = nameSides(
    placed.filter((entry) => entry.used > 1).map((entry) => ({ id: entry.id, ...spots.get(entry.id)! })),
    size.width,
  );
  if (!fonts) return null;

  return (
    <>
      <Canvas
        flat
        shadows="percentage"
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ fov: 28, near: 1, far: 120 }}
        gl={{ antialias: true }}
        onCreated={onReady}
        aria-hidden="true"
      >
        <color attach="background" args={["#5d3f2a"]} />
        <Pose aspect={aspect} />
        <Lights />
        <Window />
        <Table fonts={fonts} />
        {placed.map((entry, index) => (
          <Block
            key={entry.id}
            placed={entry}
            geometry={geometry}
            material={materials[index % materials.length]!}
            raised={hovered === entry.id || selected === entry.id}
            entryDelay={enter ? index * STAGGER_MS : null}
            still={still}
          />
        ))}
      </Canvas>
      <ul className="mat-labels" aria-label="Deals on the mat">
        {placed.map((entry) => {
          const deal = byId.get(entry.id)!;
          const shown = hovered === entry.id || selected === entry.id;
          const { left } = spots.get(entry.id)!;
          const half = OPEN_NAME_WIDTH / 2;
          const inside = Math.min(Math.max(left, half), size.width - half);
          const label = `${deal.address}, ${deal.agentName}. ${deal.days} of ${deal.limit} quiet days used${deal.reason ? `. ${deal.reason.text}` : ""}`;
          const inner = (
            <>
              {deal.reason && deal.reason.kind !== "quiet" && (
                <span className={`mat-marker ${deal.reason.kind === "contract_late" ? "late" : ""}`}>
                  <ReasonIcon kind={deal.reason.kind} size={13} />
                </span>
              )}
              {(shown || labels.has(entry.id)) && (
                <span
                  className={`mat-name ${shown ? "shown" : ""} ${labels.get(entry.id) ?? "below"}`}
                  style={shown ? { marginLeft: inside - left } : undefined}
                  aria-hidden="true"
                >
                  {deal.address}
                  <span className="num">
                    {deal.days} days, limit {deal.limit}
                  </span>
                  {shown && deal.reason && <span>{deal.reason.text}</span>}
                </span>
              )}
            </>
          );
          const common = {
            className: "mat-hit",
            onPointerEnter: () => setHovered(entry.id),
            onPointerLeave: () => setHovered(null),
            onFocus: () => setHovered(entry.id),
            onBlur: () => setHovered(null),
          };
          return (
            <li key={entry.id} style={{ ...spots.get(entry.id), zIndex: shown ? 5 : entry.level + 1 }}>
              {deal.href ? (
                <Link href={deal.href} aria-label={label} {...common}>
                  {inner}
                </Link>
              ) : (
                <span {...common}>{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
