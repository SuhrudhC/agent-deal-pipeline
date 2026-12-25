"use client";

import { useFrame } from "@react-three/fiber";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { LIVE_STAGES, STAGE_LABEL, stageIndex, type LiveStage } from "@/domain/stages";
import { plural } from "@/view/format";
import { CURL, onStrip } from "./bend";
import { fit, type Frame, type Shot } from "./camera";
import { pointing, useLit, usePointedAt, useReadingAt } from "./highlight";
import { House, useHouse } from "./House";
import { STRIP, laneCentre, placeDeals, silenceUsed, slideOf, type Placed } from "./placement";
import { Rig } from "./Rig";
import type { PanelDeal } from "./ScenePanel";
import { Stage, useStill } from "./Stage";
import { restingState } from "./state";
import { Strips, type Pulses } from "./Strips";
import type { Press } from "./usePress";

const FRONT: Shot = { at: [0, 0, 0], distance: 34, tilt: 34, turn: 0 };
/** Seen from the front, this is the top edge of the strips. */
const HORIZON = -(FRONT.tilt * Math.PI) / 180 / CURL;
const ALL_LANES = [...LIVE_STAGES.keys()];
const ENTERED = "slipmat-entered";

/** What has to stay in the picture: five strips, from the crest to twice the limit. */
const CORNERS = [HORIZON, slideOf(0), slideOf(1), slideOf(2) + 0.45].flatMap((s) =>
  [laneCentre(0) - STRIP.width / 2, laneCentre(4) + STRIP.width / 2].map((x) => {
    const { y, z } = onStrip(s, 0, CURL);
    return new Vector3(x, y, z);
  }),
);

function placeOf({ x, s, level }: Pick<Placed, "x" | "s" | "level">, up = 0): Vector3 {
  const { y, z } = onStrip(s, level * STRIP.houseHeight + up, CURL);
  return new Vector3(x, y, z);
}

const overScene = (event: PointerEvent) => (event.target as Element).closest?.(".scene") != null;

/** Straight at one house, wherever on the curve it is. */
function closeUp(placed: Placed): Shot {
  const { x, y, z } = placeOf(placed, STRIP.houseHeight / 2);
  const slope = (placed.s * CURL * 180) / Math.PI;
  return { at: [x, y, z], distance: 11, tilt: Math.min(Math.max(66 - slope, 14), 52), turn: 26 };
}

/** Keeps each link over its house, and each stage name over its strip, while the camera moves. */
function Pinned({
  placed,
  links,
  heads,
}: {
  placed: Placed[];
  links: RefObject<Map<string, HTMLElement>>;
  heads: RefObject<(HTMLElement | null)[]>;
}) {
  useFrame(({ camera, size }) => {
    const pin = (element: HTMLElement, point: Vector3) => {
      point.project(camera);
      element.style.transform = `translate(${(((point.x + 1) / 2) * size.width).toFixed(1)}px, ${(((1 - point.y) / 2) * size.height).toFixed(1)}px)`;
    };
    for (const entry of placed) {
      const link = links.current.get(entry.id);
      if (link) pin(link, placeOf(entry, STRIP.houseHeight));
    }
    heads.current.forEach((head, lane) => head && pin(head, placeOf({ x: laneCentre(lane), s: HORIZON, level: 0 })));
  }, -1);
  return null;
}

function Houses({ placed, deals, active, lit, enter, still, state }: { placed: Placed[]; deals: Map<string, PanelDeal>; active: string | null; lit: ReadonlySet<string> | null; enter: boolean; still: boolean; state: RefObject<ReturnType<typeof restingState>> }) {
  const model = useHouse();
  return placed.map((entry, index) => {
    const kind = deals.get(entry.id)?.reason?.kind;
    return (
      <House
        key={entry.id}
        placed={entry}
        model={model}
        shade={index}
        pin={kind === "contract_late" ? "late" : kind ? "flag" : null}
        raised={active === entry.id}
        dim={lit !== null && !lit.has(entry.id) && active !== entry.id}
        enter={enter}
        still={still}
        state={state}
      />
    );
  });
}

/** The person's own deals on the strips. Holding shows where they would be if nobody called. */
export default function DealScene({
  deals,
  daysAhead,
  selected,
  jam,
  frame,
  light,
  press,
  onReady,
  onLost,
}: {
  deals: PanelDeal[];
  /** Working days to look ahead. 0 is now. */
  daysAhead: number;
  selected: string | null;
  jam: { stage: LiveStage; stuck: number } | null;
  frame: Frame;
  light: boolean;
  press: Press;
  onReady: () => void;
  onLost: () => void;
}) {
  const still = useStill();
  const pointed = usePointedAt();
  const lit = useLit();
  const state = useRef(restingState());
  const [enter] = useState(() => sessionStorage.getItem(ENTERED) === null);
  useEffect(() => sessionStorage.setItem(ENTERED, "yes"), []);
  const links = useRef(new Map<string, HTMLElement>());
  const heads = useRef<(HTMLElement | null)[]>([]);
  const [pulses, setPulses] = useState<Pulses>({});

  const byId = useMemo(() => new Map(deals.map((deal) => [deal.id, deal])), [deals]);
  const placed = useMemo(() => placeDeals(deals.map((deal) => ({ ...deal, ...deal.outlook[daysAhead - 1] }))), [deals, daysAhead]);

  // Light runs up a strip when a call has put one of its deals back near the top.
  const before = useRef(new Map(deals.map((deal) => [deal.id, silenceUsed(deal)])));
  useEffect(() => {
    const lanes = deals.filter((deal) => silenceUsed(deal) < (before.current.get(deal.id) ?? 0)).map((deal) => stageIndex(deal.stage));
    before.current = new Map(deals.map((deal) => [deal.id, silenceUsed(deal)]));
    if (lanes.length > 0) setPulses((old) => ({ ...old, ...Object.fromEntries(lanes.map((lane) => [lane, (old[lane] ?? 0) + 1])) }));
  }, [deals]);
  const wasHeld = useRef(false);
  useEffect(() => {
    if (wasHeld.current && !press.held) setPulses((old) => Object.fromEntries(ALL_LANES.map((lane) => [lane, (old[lane] ?? 0) + 1])));
    wasHeld.current = press.held;
  }, [press.held]);

  const { x, y, width, height } = frame;
  const wide = useMemo(() => fit(new PerspectiveCamera(), FRONT, CORNERS, { x, y, width, height }), [x, y, width, height]);
  const chosen = press.held ? undefined : placed.find((entry) => entry.id === selected);
  const shot = useMemo(() => (chosen ? closeUp(chosen) : wide), [chosen, wide]);
  const reading = useReadingAt(!light && !press.held && selected === null);
  const active = pointed ?? selected ?? reading;

  return (
    <>
      <Stage state={state} light={light} onReady={onReady} onLost={onLost}>
        <Strips state={state} pulses={pulses} still={still} names={false} />
        <Houses placed={placed} deals={byId} active={active} lit={chosen ? null : lit} enter={enter} still={still} state={state} />
        <Pinned placed={placed} links={links} heads={heads} />
        <Rig shot={() => shot} frame={frame} still={still} press={press} leans={overScene} />
      </Stage>
      <ul className="stage-heads" aria-hidden="true" data-away={chosen ? "" : undefined}>
        {LIVE_STAGES.map((stage, lane) => (
          <li
            key={stage}
            ref={(element) => {
              heads.current[lane] = element;
            }}
          >
            <span className={jam?.stage === stage ? "jammed" : ""}>
              <strong>{STAGE_LABEL[stage]}</strong>
              {jam?.stage === stage ? `${jam.stuck} stuck` : deals.filter((deal) => deal.stage === stage).length}
            </span>
          </li>
        ))}
      </ul>
      <ul className="house-links" aria-label="Deals on the strips">
        {placed.map((entry) => {
          const deal = byId.get(entry.id)!;
          const open = active === entry.id;
          const label = `${deal.address}, ${deal.agentName}. ${deal.limit === null ? "Waiting on the seller" : `${deal.days} of ${deal.limit} quiet days used`}${deal.reason ? `. ${deal.reason.text}` : ""}`;
          const inner = open && (
            <span className="house-name" aria-hidden="true">
              <strong>{deal.address}</strong>
              <span>
                {deal.limit === null ? "Waiting on the seller" : `${plural(deal.days, "quiet day")}, limit ${deal.limit}`}
              </span>
              {deal.booked && deal.limit !== null && <span>Next step booked</span>}
            </span>
          );
          return (
            <li
              key={entry.id}
              ref={(element) => {
                if (element) links.current.set(entry.id, element);
                else links.current.delete(entry.id);
              }}
              data-lane={entry.lane}
              style={{ zIndex: open ? 5 : 1 }}
            >
              {deal.href ? (
                <Link href={deal.href} aria-label={label} scroll={false} className="house-hit" {...pointing(entry.id)}>
                  {inner}
                </Link>
              ) : (
                <span role="img" aria-label={label} className="house-hit" {...pointing(entry.id)}>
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
