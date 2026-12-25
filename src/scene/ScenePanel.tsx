"use client";

import dynamic from "next/dynamic";
import { useParams, usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { DEMO_AGENT, type AgentId } from "@/domain/agents";
import { isPastLimit, type AttentionReason, type Silence } from "@/domain/attention";
import { addWorkingDays, type Day } from "@/domain/calendar";
import type { Actor } from "@/domain/events";
import { STAGE_LABEL, STAGE_LIMITS, type LiveStage } from "@/domain/stages";
import { DAYS_AHEAD } from "@/view/deal";
import { longDay, plural } from "@/view/format";
import type { Frame } from "./camera";
import { Guard } from "./Guard";
import { useLightOnly, useLit } from "./highlight";
import type { SceneDeal } from "./placement";
import { StripsDrawing } from "./StripsDrawing";
import { useDaysPassing, usePress } from "./usePress";

export interface PanelDeal extends SceneDeal {
  agent: AgentId;
  agentName: string;
  address: string;
  reason: AttentionReason | null;
  /** In its stage for longer than that stage should take. */
  stuck: boolean;
  /** Its silence on each of the next working days, if nobody calls. */
  outlook: Silence[];
  /** Null when this person may see the deal but not open it. */
  href: `/deal/${string}` | null;
}

const DealScene = dynamic(() => import("./DealScene"), { ssr: false });

/** Matches the breakpoint in app.css. */
const WIDE = "(min-width: 1000px)";
const DAY_MS = 800;

/** The dark half of the window, beside the paper. Null on phones. */
function besidePaper(): Frame | null {
  const paper = document.querySelector(".sheet")?.getBoundingClientRect();
  if (!paper || !window.matchMedia(WIDE).matches) return null;
  const x = paper.right + 28;
  const y = 150;
  return { x, y, width: Math.max(window.innerWidth - x - 36, 200), height: Math.max(window.innerHeight - y - 144, 200) };
}

/** On a phone the scene is a picture in the page. It loads only when scrolled near. */
function useBoxFrame(wanted: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!wanted || !element) return;
    let near = false;
    const measure = () => {
      if (near) setFrame({ x: 10, y: 56, width: element.clientWidth - 20, height: element.clientHeight - 72 });
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        near ||= entry?.isIntersecting === true;
        measure();
      },
      { rootMargin: "500px" },
    );
    const resize = new ResizeObserver(measure);
    watch.observe(element);
    resize.observe(element);
    return () => {
      watch.disconnect();
      resize.disconnect();
      setFrame(null);
    };
  }, [wanted]);
  return { ref, frame };
}

export function ScenePanel({
  deals,
  role,
  today,
  jam,
}: {
  deals: PanelDeal[];
  role: Actor;
  today: Day;
  jam: { stage: LiveStage; stuck: number } | null;
}) {
  const path = usePathname();
  const { id } = useParams<{ id?: string }>();
  const [frame, setFrame] = useState<Frame | null>(null);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onLost = useCallback(() => setReady(false), []);
  const team = role === "manager" || path === "/team";
  const shown = team ? deals : deals.filter((deal) => deal.agent === DEMO_AGENT);

  const area = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const press = usePress(area, button);
  const daysAhead = useDaysPassing(press.held, DAYS_AHEAD, DAY_MS);

  useEffect(() => {
    let narrow = true;
    const measure = () => {
      const next = besidePaper();
      setFrame(next);
      // Moving between the wide and the narrow layout starts a new scene. Any other resize keeps it.
      if ((next === null) !== narrow) setReady(false);
      narrow = next === null;
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const jammed = path === "/team" && jam ? shown.filter((deal) => deal.stuck && deal.stage === jam.stage) : null;
  useLightOnly(jammed && jammed.map((deal) => deal.id));
  const lit = useLit();
  const matching = lit === null ? null : shown.filter((deal) => lit.has(deal.id)).length;
  const later = shown.map((deal) => ({ ...deal, ...deal.outlook[daysAhead - 1] }));
  const box = useBoxFrame(frame === null);
  const scene = (into: Frame, light: boolean) => (
    <div className={`scene-stage ${ready ? "ready" : ""}`}>
      <Guard onFail={onLost}>
        <DealScene
          deals={shown}
          daysAhead={daysAhead}
          selected={id ? decodeURIComponent(id) : null}
          jam={team ? jam : null}
          frame={into}
          light={light}
          press={press}
          onReady={onReady}
          onLost={onLost}
        />
      </Guard>
    </div>
  );

  const past = (ahead: number) => shown.filter((deal) => isPastLimit(deal.outlook[ahead - 1] ?? deal)).length;
  const more = past(daysAhead) - past(0);
  const open = shown.find((deal) => deal.id === id);
  return (
    <aside className="scene" aria-label="Deals by stage and silence" ref={area} id="picture">
      {frame ? (
        <>
          {!ready && (
            <div className="drawing-beside" style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height }}>
              <StripsDrawing deals={later} lit={lit} />
            </div>
          )}
          {scene(frame, false)}
        </>
      ) : (
        <div className="scene-box" ref={box.ref}>
          {!ready && <StripsDrawing deals={later} lit={lit} />}
          {box.frame && scene(box.frame, true)}
        </div>
      )}
      <div className="scene-foot">
        <p role="status">
          {daysAhead > 0 ? (
            <>
              <strong>If nobody calls until {longDay(addWorkingDays(today, daysAhead))}</strong>
              {more === 0 ? "Nothing new passes the limit." : `${plural(more, "more deal passes", "more deals pass")} the limit.`}
            </>
          ) : open ? (
            <>
              <strong>{plural(open.days, "quiet day")} so far</strong>
              {open.limit === null ? "Not counted, because the seller asked for time." : open.days > open.limit ? `Past the limit of ${open.limit}.` : `The limit is ${open.limit}${open.booked ? ", doubled while a next step is booked" : ""}.`}
            </>
          ) : jammed && jam ? (
            <>
              <strong>
                {plural(jammed.length, "stuck deal is", "stuck deals are")} lit
              </strong>
              In {STAGE_LABEL[jam.stage]} for over {STAGE_LIMITS[jam.stage].stageDays} days. Height shows silence, not time in the stage.
            </>
          ) : matching !== null ? (
            <>
              <strong>{plural(matching, "matching deal is", "matching deals are")} lit</strong>
              Lower means quieter. The yellow line is the limit.
            </>
          ) : (
            <>
              <strong>Lower means quieter</strong>
              {plural(past(0), "deal is", "deals are")} past the yellow limit. A pin means it needs you.
            </>
          )}
        </p>
        <button ref={button} type="button" className="hold-button">
          <span className="hold-mark" />
          Hold to look ahead
        </button>
      </div>
    </aside>
  );
}
