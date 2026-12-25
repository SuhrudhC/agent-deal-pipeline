"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { easing } from "maath";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { LiveStage } from "@/domain/stages";
import { CURL, onStrip } from "./bend";
import type { Shot } from "./camera";
import { House, useHouse } from "./House";
import { laneCentre, placeDeals, slideOf, type SceneDeal } from "./placement";
import { Rig } from "./Rig";
import { Stage, useStill } from "./Stage";
import { restingState, type SceneState } from "./state";
import { Strips, type Pulses } from "./Strips";
import type { Press } from "./usePress";

/** The parts of the page that look out onto the scene. Matches `data-view` in the page. */
export const VIEWS = ["hero", "stages", "slide", "limit", "back", "all"] as const;
export type View = (typeof VIEWS)[number];

const deal = (id: string, stage: LiveStage, days: number, limit: number): SceneDeal => ({ id, stage, days, limit });

/** The deal the story follows. */
const STAR = "star";
const LIMIT = 3;
const DEALS: SceneDeal[] = [
  deal(STAR, "offer_out", 0, LIMIT),
  deal("a", "lead", 0, 4),
  deal("b", "lead", 2, 5),
  deal("c", "lead", 1, 6),
  deal("d", "evaluating", 1, 5),
  deal("e", "evaluating", 2, 4),
  deal("f", "offer_out", 3, 6),
  deal("g", "negotiating", 0, 5),
  deal("h", "negotiating", 2, 6),
  deal("i", "under_contract", 1, 7),
  deal("j", "under_contract", 3, 7),
];

/** How many days nobody has called, in each part of the story. */
const SCROLLED_DAYS: Record<View, number> = { hero: 0, stages: 0, slide: 2, limit: 4, back: 5, all: 1 };

/** The scene for what the page shows. `called` puts the star back on top while the rest stay put. */
function dealsAfter(days: number, called: boolean): SceneDeal[] {
  return DEALS.map((entry) => ({ ...entry, days: entry.id === STAR && called ? 0 : entry.days + days }));
}

const starAt = (days: number) => {
  const { y, z } = onStrip(slideOf(Math.min(days / LIMIT, 2)), 0.2, CURL);
  return [laneCentre(2), y, z] as const;
};

type Pose = Required<Shot> & { splay: number };
const pose = (at: Shot["at"], distance: number, tilt: number, turn: number, roll: number, splay: number): Pose => ({ at, distance, tilt, turn, roll, splay });

const WIDE: Record<View, Pose> = {
  hero: pose([-1.6, -3.3, 1.2], 24, 12, 54, -8, 1),
  stages: pose([-3.1, -2.6, 2], 25, 40, 4, 0, 0),
  slide: pose([-1.2, -1.6, 4], 15, 24, 32, 0, 0),
  limit: pose([-2.6, -2.7, 4.8], 15, 30, -20, 0, 0),
  back: pose([1.2, -1, 2], 16, 38, 24, 0, 0),
  all: pose([-3.6, -2.2, 2], 25, 20, 34, -4, 0.45),
};
const TALL: Record<View, Pose> = {
  hero: pose([0, -5.8, 0], 34, 16, 44, -7, 1),
  stages: pose([0, -5.4, 2], 48, 32, 0, 0, 0),
  slide: pose([0, -4.2, 4], 24, 26, 20, 0, 0),
  limit: pose([0, -5.6, 5], 25, 24, -16, 0, 0),
  back: pose([0, -3, 2], 24, 34, 16, 0, 0),
  all: pose([0, -5.4, 2], 42, 26, 24, -3, 0.35),
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function between(a: Pose, b: Pose, t: number): Pose {
  return {
    at: [mix(a.at[0], b.at[0], t), mix(a.at[1], b.at[1], t), mix(a.at[2], b.at[2], t)],
    distance: mix(a.distance, b.distance, t),
    tilt: mix(a.tilt, b.tilt, t),
    turn: mix(a.turn, b.turn, t),
    roll: mix(a.roll, b.roll, t),
    splay: mix(a.splay, b.splay, t),
  };
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Where the page is between two views, so the camera follows the scroll instead of jumping. */
function posedByScroll(sections: HTMLElement[], poses: Record<View, Pose>): Pose {
  const middle = window.innerHeight / 2;
  const centres = sections.map((section) => {
    const { top, height } = section.getBoundingClientRect();
    return top + height / 2;
  });
  const next = centres.findIndex((centre) => centre > middle);
  const viewOf = (index: number) => poses[sections[index]!.dataset.view as View];
  if (next === 0) return viewOf(0);
  if (next === -1) return viewOf(sections.length - 1);
  const from = centres[next - 1]!;
  const t = (middle - from) / (centres[next]! - from);
  // Each view holds still for a while before the camera leaves it.
  return between(viewOf(next - 1), viewOf(next), smooth(Math.min(Math.max((t - 0.15) / 0.7, 0), 1)));
}

const AMBIENT_MS = 2300;

function Houses({ days, called, lane, still, state }: { days: number; called: boolean; lane: number; still: boolean; state: RefObject<SceneState> }) {
  const model = useHouse();
  const placed = useMemo(() => placeDeals(dealsAfter(days, called)), [days, called]);
  return placed
    .filter((entry) => entry.lane === lane)
    .map((entry) => (
      <House
        key={entry.id}
        placed={entry}
        model={model}
        shade={DEALS.findIndex(({ id }) => id === entry.id)}
        pin={entry.used > 1 ? "flag" : null}
        raised={false}
        enter
        still={still}
        state={state}
        origin={laneCentre(lane)}
      />
    ));
}

function Mood({ goal, seen, held, state }: { goal: () => Pose; seen: () => boolean; held: boolean; state: RefObject<SceneState> }) {
  const invalidate = useThree((three) => three.invalidate);
  const wasHeld = useRef(false);
  useEffect(() => {
    if (wasHeld.current && !held) state.current.shock = 1;
    wasHeld.current = held;
    invalidate();
  }, [held, state, invalidate]);
  useEffect(() => {
    const redraw = () => seen() && invalidate();
    window.addEventListener("scroll", redraw, { passive: true });
    return () => window.removeEventListener("scroll", redraw);
  });
  useFrame((_, delta) => {
    const step = Math.min(delta, 1 / 20);
    const now = state.current;
    const moving = [
      easing.damp(now, "splay", held ? 0.55 : goal().splay, 0.5, step),
      easing.damp(now, "curl", held ? CURL * 0.86 : CURL, 0.6, step),
      easing.damp(now, "shock", 0, 0.32, step),
    ];
    if (moving.some(Boolean)) invalidate();
  }, -4);
  return null;
}

/** What the landing page looks out on: scrolling moves the camera, and holding makes days pass. */
export default function LandingScene({
  root,
  view,
  days,
  press,
  onReady,
  onLost,
}: {
  root: RefObject<HTMLElement | null>;
  view: View | null;
  /** Days passed while holding. 0 when nobody is. */
  days: number;
  press: Press;
  onReady: () => void;
  onLost: () => void;
}) {
  const still = useStill();
  const state = useRef(restingState(1));
  const [window_, setWindow] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const [pulses, setPulses] = useState<Pulses>({});
  const { held } = press;
  const shownView = view ?? "hero";

  useEffect(() => {
    const measure = () => setWindow({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Light runs along a strip now and then, but only while someone can see it.
  const watching = view !== null && !held && !still;
  useEffect(() => {
    if (!watching) return;
    let turn = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const lane = [3, 1, 4, 2, 0][turn++ % 5]!;
      setPulses((before) => ({ ...before, [lane]: (before[lane] ?? 0) + 1 }));
    }, AMBIENT_MS);
    return () => clearInterval(timer);
  }, [watching]);

  // Letting go is the call that puts every deal back on top.
  const wasHeld = useRef(false);
  useEffect(() => {
    if (wasHeld.current && !held) setPulses((before) => Object.fromEntries([0, 1, 2, 3, 4].map((lane) => [lane, (before[lane] ?? 0) + 1])));
    wasHeld.current = held;
  }, [held]);

  const poses = window_.width / window_.height < 0.9 ? TALL : WIDE;
  const windows = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-view]") ?? [])];
  /** Whether any part of the scene is on screen, and not under the paper. */
  const seen = () =>
    windows().some((section) => {
      const { top, bottom } = section.getBoundingClientRect();
      return bottom > 0 && top < window.innerHeight;
    });
  const scrolled = () => {
    const sections = windows();
    return sections.length === 0 ? poses.hero : posedByScroll(sections, poses);
  };
  const shot = (): Shot => {
    if (!held) return scrolled();
    const at = starAt(days);
    const far = poses === TALL ? 1.6 : 1;
    return { at: [at[0] - 1.6 / far, at[1] - 0.2, at[2]], distance: (11 - Math.min(days, 6) * 0.35) * far, tilt: 9 + days * 1.6, turn: 66 - days * 5, roll: -9 };
  };
  const passed = held ? days : SCROLLED_DAYS[shownView];
  const called = !held && shownView === "back";

  return (
    <Stage state={state} light={window_.width < 1000} onReady={onReady} onLost={onLost}>
      <Mood goal={scrolled} seen={seen} held={held} state={state} />
      <Strips state={state} pulses={pulses} still={still}>
        {(lane) => <Houses days={passed} called={called} lane={lane} still={still} state={state} />}
      </Strips>
      <Rig shot={shot} frame={{ x: 0, y: 0, ...window_ }} still={still} press={press} speed={held ? 0.7 : 0.4} leans={seen} />
    </Stage>
  );
}
