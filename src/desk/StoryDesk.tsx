"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { easing } from "maath";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { MathUtils, Vector3, type Group } from "three";
import { inScene, type Shot } from "./camera";
import { Desk, useStill } from "./Desk";
import { Pin, useHouse } from "./House";
import { MAT, depthOf, laneCentre } from "./placement";
import { Rig } from "./Rig";
import { Lens } from "./Surroundings";

/** The story's one house sits under Under contract, next to the knife. */
const LANE = laneCentre(4);
const { lerp, smoothstep } = MathUtils;

/** Houses that join it at the end: lane, and share of the silence limit used. */
const OTHERS: [lane: number, used: number, side: number][] = [
  [0, 0.05, 0], [0, 0.42, -0.62], [0, 0.42, 0], [0, 0.72, 0.4], [1, 0.3, -0.3], [1, 0.3, 0.34], [1, 1.35, 0.1],
  [2, 0.5, -0.62], [2, 0.5, 0], [2, 0.5, 0.62], [2, 1.75, -0.2], [3, 0.12, 0.2], [3, 0.6, -0.4], [3, 1.55, 0.35], [4, 0.45, -0.5],
];

/** How much of the limit is used at each point of the story, and how the house gets there. */
function heroPose(step: number) {
  const slide = 0.34 + smoothstep(step, 0.15, 1.35) * 0.6;
  const fall = smoothstep(step, 1.35, 1.95);
  const back = smoothstep(step, 2.35, 3);
  const used = lerp(slide + fall * 0.5, 0, back);
  const size = lerp(1.9, 1, smoothstep(step, 3.2, 3.9));
  const ground = lerp(MAT.thickness + 0.014, 0.004, used > 1 ? 1 : 0);
  return {
    used,
    size,
    x: LANE,
    y: lerp(ground, MAT.thickness + 0.014, back) + Math.sin(Math.PI * back) * 1.8,
    z: depthOf(used),
    turn: fall * (1 - back) * 0.34,
    tip: Math.sin(Math.PI * fall) * 0.22 * (1 - back),
  };
}

/** The light goes as the deal falls, and comes back with it. */
const duskAt = (step: number) => smoothstep(step, 1.3, 1.95) * (1 - smoothstep(step, 2.35, 3));

interface View extends Omit<Shot, "at"> {
  /** Offset from the house, except in the last view, which is of the whole mat. */
  at: readonly [number, number, number];
}

const WIDE_VIEWS: readonly View[] = [
  { at: [1.05, 0, 0.3], distance: 10, tilt: 82, turn: -3, focus: 5 },
  { at: [-1, 0, 0], distance: 8, tilt: 32, turn: 30, focus: 2.6 },
  { at: [1.45, 0, 0.1], distance: 8.4, tilt: 24, turn: -28, focus: 2.4 },
  { at: [-1.6, 0, 0.2], distance: 9, tilt: 44, turn: 16, focus: 3 },
  { at: [-3.6, 0, 0.5], distance: 33, tilt: 66, turn: -8, focus: 14 },
];
const TALL_VIEWS: readonly View[] = [
  { at: [0.1, 0, 0.8], distance: 11, tilt: 80, turn: -3, focus: 6 },
  { at: [0.45, 0, 1.5], distance: 12, tilt: 40, turn: 24, focus: 4 },
  { at: [-0.6, 0, 1.9], distance: 12, tilt: 34, turn: -22, focus: 4 },
  { at: [0, 0, 1.3], distance: 12, tilt: 48, turn: 14, focus: 4 },
  { at: [-0.4, 0, 4.2], distance: 50, tilt: 68, turn: -6, focus: 20 },
];

function viewAt(views: readonly View[], step: number): Shot {
  const index = Math.min(Math.floor(step), views.length - 2);
  const from = views[index]!;
  const to = views[index + 1]!;
  const t = smoothstep(step - index, 0.05, 0.95);
  const house = heroPose(step);
  const last = views.length - 1;
  const point = (view: View, which: number) =>
    which === last
      ? new Vector3(...view.at)
      : inScene(house.x, 0, house.z).add(new Vector3(...view.at));
  const at = point(from, index).lerp(point(to, index + 1), t);
  const mix = (key: "distance" | "tilt" | "turn" | "focus") => lerp(from[key], to[key], t);
  return { at: [at.x, at.y, at.z], distance: mix("distance"), tilt: mix("tilt"), turn: mix("turn"), focus: mix("focus") };
}

/** Turns scrolling into a step: 1.5 is halfway between the second and third section. */
function readStep(): number {
  const middle = window.innerHeight / 2;
  const centres = [...document.querySelectorAll("[data-step]")].map((section) => {
    const box = section.getBoundingClientRect();
    return box.top + box.height / 2;
  });
  const next = centres.findIndex((centre) => centre > middle);
  if (next === 0) return 0;
  if (next === -1) return centres.length - 1;
  const before = centres[next - 1]!;
  return next - 1 + (middle - before) / (centres[next]! - before);
}

function Actors({ step, still }: { step: RefObject<number>; still: boolean }) {
  const { geometry, materials } = useHouse();
  const invalidate = useThree((state) => state.invalidate);
  const hero = useRef<Group>(null);
  const others = useRef<Group>(null);
  const target = useRef(0);

  useEffect(() => {
    const scrolled = () => {
      const now = readStep();
      target.current = still ? Math.round(now) : now;
      invalidate();
    };
    scrolled();
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("resize", scrolled);
    return () => {
      window.removeEventListener("scroll", scrolled);
      window.removeEventListener("resize", scrolled);
    };
  }, [invalidate, still, step]);

  useFrame((_, delta) => {
    if (still) step.current = target.current;
    else if (easing.damp(step, "current", target.current, 0.22, Math.min(delta, 1 / 20))) invalidate();
    const pose = heroPose(step.current);
    hero.current?.position.set(pose.x, pose.y, pose.z);
    hero.current?.rotation.set(pose.tip, pose.turn, 0);
    hero.current?.scale.setScalar(pose.size);
    const arrive = smoothstep(step.current, 3.1, 3.95);
    if (!others.current) return;
    others.current.visible = arrive > 0;
    others.current.children.forEach((child, index) => {
      const used = OTHERS[index]![1];
      const own = smoothstep(arrive, (index / OTHERS.length) * 0.5, 0.5 + (index / OTHERS.length) * 0.5);
      child.position.y = (used > 1 ? 0.004 : MAT.thickness + 0.014) + (1 - own) * 9;
    });
  }, -3);

  return (
    <>
      <group ref={hero}>
        <mesh geometry={geometry} material={materials[0]} castShadow receiveShadow />
      </group>
      <group ref={others} visible={false}>
        {OTHERS.map(([lane, used, side], index) => (
          <group key={index} position={[laneCentre(lane) + side, 9, depthOf(used)]} rotation={[0, used > 1 ? 0.24 : 0, 0]}>
            <mesh geometry={geometry} material={materials[index % materials.length]} castShadow receiveShadow />
            {used > 1 && <Pin late={false} />}
          </group>
        ))}
      </group>
    </>
  );
}

export default function StoryDesk({ onReady, onLost }: { onReady: () => void; onLost: () => void }) {
  const still = useStill();
  const step = useRef(0);
  const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  useEffect(() => {
    const measure = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const frame = useMemo(() => ({ x: 0, y: 0, ...size }), [size]);
  const tall = size.width < 1000;
  const views = tall ? TALL_VIEWS : WIDE_VIEWS;
  const shot = () => viewAt(views, step.current);
  return (
    <Desk onReady={onReady} onLost={onLost} dusk={() => duskAt(step.current)}>
      <Actors step={step} still={still} />
      <Rig shot={shot} frame={frame} still={still} speed={0.12} />
      <Lens focus={() => new Vector3(...shot().at)} range={() => shot().focus} still={still} light={tall} />
    </Desk>
  );
}
