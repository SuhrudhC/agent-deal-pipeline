"use client";

import { useFrame, useThree } from "@react-three/fiber";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { type BufferGeometry, type Group, type MeshStandardMaterial, PerspectiveCamera, Vector3 } from "three";
import { stageIndex, type LiveStage } from "@/domain/stages";
import { fit, inScene, type Frame, type Shot } from "./camera";
import { Desk, useStill } from "./Desk";
import type { DeskDeal } from "./DeskPanel";
import { Pin, useHouse } from "./House";
import { MAT, TABLE, depthOf, laneCentre, limitEdge, placeDeals, tableEdge, type Placed } from "./placement";
import { Rig } from "./Rig";
import { Lens } from "./Surroundings";

const SLIDE_MS = 1100;
const ENTRY_MS = 1300;
const STAGGER_MS = 38;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

/** Past the limit a house sits on wood, lower than the mat, and starts to turn. */
function restingPose({ x, z, level, used }: Placed) {
  const slip = Math.max(0, used - 0.5);
  const lean = (Math.sin(x * 12.9 + z * 4.1) > 0 ? 1 : -1) * Math.min(slip / 1.5, 1) * 0.3;
  const ground = used > 1 ? 0.004 : MAT.thickness + 0.014;
  return { x, y: ground + level * TABLE.blockHeight, z, turn: lean, tip: used >= 2 ? 0.13 : 0 };
}
type Pose = ReturnType<typeof restingPose>;

interface HouseProps {
  placed: Placed;
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
  pin: "late" | "flag" | null;
  raised: boolean;
  entryDelay: number | null;
  still: boolean;
}

function House({ placed, geometry, material, pin, raised, entryDelay, still }: HouseProps) {
  const body = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const pose = restingPose(placed);
  const goal = useRef(pose);
  const move = useRef<{ from: Pose; start: number | null; length: number; delay: number } | null>(null);
  const lift = useRef(0);
  const { x, y, z, turn, tip } = pose;

  useLayoutEffect(() => {
    const block = body.current;
    if (!block) return;
    goal.current = { x, y, z, turn, tip };
    const first = block.userData.settled !== true;
    block.userData.settled = true;
    if (still || (first && entryDelay === null)) {
      block.position.set(x, y, z);
      block.rotation.set(tip, turn, 0);
    } else {
      const from = first
        ? { x, y: y + 5, z: Math.min(z, depthOf(0)), turn: turn + 0.5, tip: 0 }
        : { x: block.position.x, y: block.position.y, z: block.position.z, turn: block.rotation.y, tip: block.rotation.x };
      if (first) block.position.set(from.x, from.y, from.z);
      move.current = { from, start: null, length: first ? ENTRY_MS : SLIDE_MS, delay: first ? (entryDelay ?? 0) : 0 };
    }
    invalidate();
  }, [x, y, z, turn, tip, still, entryDelay, invalidate]);

  useEffect(() => invalidate(), [raised, invalidate]);

  useFrame(({ clock }, delta) => {
    const block = body.current;
    if (!block) return;
    let baseY = goal.current.y;
    const current = move.current;
    if (current) {
      const now = clock.elapsedTime * 1000;
      current.start ??= now;
      const t = Math.min(Math.max((now - current.start - current.delay) / current.length, 0), 1);
      const to = goal.current;
      const mix = (a: number, b: number, k: number) => a + (b - a) * k;
      // It drops first, then slides, so the eye reads the distance as time passing.
      const drop = current.from.y > to.y + 2 ? easeOut(Math.min(t * 2.4, 1)) : easeOut(t);
      const slide = current.from.y > to.y + 2 ? easeOut(Math.max((t - 0.32) / 0.68, 0)) : easeOut(t);
      const rescued = current.from.z - to.z > 0.5;
      block.position.x = mix(current.from.x, to.x, slide);
      block.position.z = mix(current.from.z, to.z, slide);
      block.rotation.set(mix(current.from.tip, to.tip, slide), mix(current.from.turn, to.turn, slide), 0);
      baseY = mix(current.from.y, to.y, drop) + (rescued ? Math.sin(Math.PI * t) * 1.5 : 0);
      if (t === 1) move.current = null;
      invalidate();
    }
    const wanted = raised ? 0.2 : 0;
    const gap = wanted - lift.current;
    lift.current = still || Math.abs(gap) < 0.002 ? wanted : lift.current + gap * Math.min(delta * 14, 1);
    if (lift.current !== wanted) invalidate();
    block.position.y = baseY + lift.current;
  });

  return (
    <group ref={body}>
      <mesh geometry={geometry} material={material} castShadow receiveShadow />
      {pin && <Pin late={pin === "late"} />}
    </group>
  );
}

function Houses({ placed, deals, active, enter, still }: { placed: Placed[]; deals: Map<string, DeskDeal>; active: string | null; enter: boolean; still: boolean }) {
  const { geometry, materials } = useHouse();
  return placed.map((entry, index) => {
    const kind = deals.get(entry.id)?.reason?.kind;
    return (
      <House
        key={entry.id}
        placed={entry}
        geometry={geometry}
        material={materials[index % materials.length]!}
        pin={kind === "contract_late" ? "late" : kind ? "flag" : null}
        raised={active === entry.id}
        entryDelay={enter ? index * STAGGER_MS : null}
        still={still}
      />
    );
  });
}

/** The lane where deals are jammed, lit from within the mat. */
function JamLane({ stage }: { stage: LiveStage }) {
  return (
    <mesh position={[laneCentre(stageIndex(stage)), MAT.thickness + 0.014, (depthOf(0) + limitEdge) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[TABLE.laneWidth - 0.04, TABLE.perLimit - 0.16]} />
      <meshBasicMaterial color="#ffc02e" transparent opacity={0.2} depthWrite={false} />
    </mesh>
  );
}

/** Keeps each link exactly over its house while the camera moves. */
function Pinned({
  placed,
  links,
  jam,
  jamChip,
}: {
  placed: Placed[];
  links: RefObject<Map<string, HTMLElement>>;
  jam: LiveStage | null;
  jamChip: RefObject<HTMLElement | null>;
}) {
  const point = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    const labels: { x: number; y: number }[] = [];
    const label = labelSize(size.width);
    if (jam && jamChip.current) {
      point.copy(inScene(laneCentre(stageIndex(jam)), MAT.thickness, depthOf(0.86))).project(camera);
      jamChip.current.style.transform = `translate(${(((point.x + 1) / 2) * size.width).toFixed(1)}px, ${(((1 - point.y) / 2) * size.height).toFixed(1)}px)`;
    }
    for (const entry of placed) {
      const link = links.current.get(entry.id);
      if (!link) continue;
      const { x, y, z } = restingPose(entry);
      point.copy(inScene(x, y + TABLE.blockHeight, z)).project(camera);
      const left = ((point.x + 1) / 2) * size.width;
      const top = ((1 - point.y) / 2) * size.height;
      link.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      if (entry.used <= 1) continue;
      // Neighbours at the table edge would cover each other's names, so names step down.
      let row = top;
      while (labels.some((other) => Math.abs(other.x - left) < label.width && Math.abs(other.y - row) < label.height)) row += 4;
      labels.push({ x: left, y: row });
      link.style.setProperty("--drop", `${(row - top).toFixed(1)}px`);
      // Its line to the house runs behind the names it stepped past.
      link.style.setProperty("--layer", row > top ? "0" : "1");
    }
  }, -1);
  return null;
}

const CORNERS = [
  [-5.75, -5.35],
  [5.2, -5.35],
  [-5.75, tableEdge + 0.7],
  [5.2, tableEdge + 0.7],
].map(([x, z]) => inScene(x!, 0, z!));

const OVERVIEW: Shot = { at: [0, 0, 0], distance: 34, tilt: 71, turn: 0, focus: 16 };
const TEAM: Shot = { at: [0, 0, 0], distance: 34, tilt: 50, turn: 13, focus: 11 };
const CLOSE = { distance: 10, tilt: 38, turn: 24, focus: 2.6 };

/** Room a name needs. Matches .house-name in globals.css, which drops its second line on narrow windows. */
const labelSize = (windowWidth: number) => (windowWidth > 1250 ? { width: 124, height: 44 } : { width: 104, height: 28 });
const ENTERED = "slipmat-entered";

export default function DealDesk({
  deals,
  selected,
  view,
  jam,
  frame,
  light,
  onReady,
  onLost,
}: {
  deals: DeskDeal[];
  selected: string | null;
  view: "mine" | "team";
  jam: { stage: LiveStage; stuck: number } | null;
  frame: Frame;
  /** Phones: skip the costly lens effects. */
  light: boolean;
  onReady: () => void;
  onLost: () => void;
}) {
  const still = useStill();
  const [hovered, setHovered] = useState<string | null>(null);
  const [enter] = useState(() => !still && sessionStorage.getItem(ENTERED) === null);
  useEffect(() => sessionStorage.setItem(ENTERED, "yes"), []);
  const links = useRef(new Map<string, HTMLElement>());
  const jamChip = useRef<HTMLLIElement>(null);

  const byId = useMemo(() => new Map(deals.map((deal) => [deal.id, deal])), [deals]);
  const placed = useMemo(() => placeDeals(deals), [deals]);
  const chosen = placed.find((entry) => entry.id === selected);
  const { x, y, width, height } = frame;
  const wide = useMemo(
    () => fit(new PerspectiveCamera(), view === "team" ? TEAM : OVERVIEW, CORNERS, { x, y, width, height }),
    [view, x, y, width, height],
  );
  const shot = useMemo((): Shot => {
    if (!chosen) return wide;
    const at = inScene(chosen.x, 0.2, chosen.z);
    return { ...CLOSE, at: [at.x, at.y, at.z] };
  }, [chosen, wide]);
  const focus = useMemo(() => new Vector3(...shot.at), [shot]);
  const active = hovered ?? selected;

  return (
    <>
      <Desk onReady={onReady} onLost={onLost}>
        {jam && view === "team" && !chosen && <JamLane stage={jam.stage} />}
        <Houses placed={placed} deals={byId} active={active} enter={enter} still={still} />
        <Pinned placed={placed} links={links} jam={jam && view === "team" ? jam.stage : null} jamChip={jamChip} />
        <Rig shot={() => shot} frame={frame} still={still} />
        <Lens focus={() => focus} range={() => shot.focus} still={still} light={light} />
      </Desk>
      <ul className="house-links" aria-label="Deals on the mat">
        {jam && view === "team" && !chosen && (
          <li ref={jamChip} aria-hidden="true">
            <span className="jam-chip">{jam.stuck} stuck too long</span>
          </li>
        )}
        {placed.map((entry) => {
          const deal = byId.get(entry.id)!;
          const open = active === entry.id;
          const fallen = entry.used > 1 && !chosen;
          // The page already names this deal.
          const isPage = chosen?.id === entry.id;
          const label = `${deal.address}, ${deal.agentName}. ${deal.days} of ${deal.limit} quiet days used${deal.reason ? `. ${deal.reason.text}` : ""}`;
          const inner = (open || fallen) && (
            <span className={`house-name ${open ? "open" : ""}`} aria-hidden="true">
              {!isPage && <strong>{deal.address}</strong>}
              <span>{isPage ? `${deal.days} of ${deal.limit} quiet days` : `${deal.days} quiet ${deal.days === 1 ? "day" : "days"}, limit ${deal.limit}`}</span>
              {open && !isPage && deal.reason && deal.reason.kind !== "quiet" && <span>{deal.reason.text}</span>}
            </span>
          );
          const common = {
            className: "house-hit",
            onPointerEnter: () => setHovered(entry.id),
            onPointerLeave: () => setHovered(null),
            onFocus: () => setHovered(entry.id),
            onBlur: () => setHovered(null),
          };
          return (
            <li
              key={entry.id}
              ref={(element) => {
                if (element) links.current.set(entry.id, element);
                else links.current.delete(entry.id);
              }}
              style={{ zIndex: open ? 5 : "var(--layer, 1)" }}
            >
              {deal.href ? (
                <Link href={deal.href} aria-label={label} scroll={false} {...common}>
                  {inner}
                </Link>
              ) : (
                <span role="img" aria-label={label} {...common}>
                  {inner}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
