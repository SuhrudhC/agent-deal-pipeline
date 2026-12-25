"use client";

import dynamic from "next/dynamic";
import { useParams, usePathname } from "next/navigation";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { DEMO_AGENT, type AgentId } from "@/domain/agents";
import type { AttentionReason } from "@/domain/attention";
import type { Actor } from "@/domain/events";
import type { LiveStage } from "@/domain/stages";
import type { Frame } from "./camera";
import { MatDrawing } from "./MatDrawing";
import type { MatDeal } from "./placement";

export interface DeskDeal extends MatDeal {
  agent: AgentId;
  agentName: string;
  address: string;
  reason: AttentionReason | null;
  /** Null when this person may see the deal but not open it. */
  href: `/deal/${string}` | null;
}

const DealDesk = dynamic(() => import("./DealDesk"), { ssr: false });

/** If the 3D fails for any reason, the photo of the desk stays and the app carries on. */
export class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onFail();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Matches the breakpoint in globals.css. */
const WIDE = "(min-width: 1000px)";

/** Leaves the panel and the headline clear, and composes the shot in what remains. */
function clearFrame(): Frame | null {
  if (!window.matchMedia(WIDE).matches) return null;
  const panel = Math.min(Math.max(window.innerWidth * 0.35, 420), 540);
  const x = panel + 72;
  const y = Math.min(window.innerWidth * 0.076, 160) + 92;
  return { x, y, width: Math.max(window.innerWidth - x - 64, 200), height: Math.max(window.innerHeight - y - 44, 200) };
}

/** On a phone the desk is a picture in the page. It loads only when scrolled near. */
function useBoxFrame(wanted: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!wanted || !element) return;
    let near = false;
    const measure = () => {
      if (near) setFrame({ x: 6, y: 10, width: element.clientWidth - 12, height: element.clientHeight - 16 });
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

export function DeskPanel({ deals, role, jam }: { deals: DeskDeal[]; role: Actor; jam: { stage: LiveStage; stuck: number } | null }) {
  const path = usePathname();
  const { id } = useParams<{ id?: string }>();
  const [frame, setFrame] = useState<Frame | null>(null);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onLost = useCallback(() => setReady(false), []);
  const team = role === "manager" || path === "/team";
  const shown = team ? deals : deals.filter((deal) => deal.agent === DEMO_AGENT);

  useEffect(() => {
    const measure = () => {
      const next = clearFrame();
      setFrame(next);
      if (!next) setReady(false);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const box = useBoxFrame(frame === null);
  const scene = (into: Frame, light: boolean) => (
    <div className={`scene-stage ${ready ? "ready" : ""}`}>
      <Guard onFail={onLost}>
        <DealDesk
          deals={shown}
          selected={id ? decodeURIComponent(id) : null}
          view={team ? "team" : "mine"}
          jam={jam}
          frame={into}
          light={light}
          onReady={onReady}
          onLost={onLost}
        />
      </Guard>
    </div>
  );

  const past = shown.filter((deal) => deal.days > deal.limit);
  return (
    <aside className="scene" aria-label="The mat">
      <div className="scene-photo dim" />
      {frame ? (
        scene(frame, false)
      ) : (
        <div className="scene-flat" id="mat">
          <div className="scene-box" ref={box.ref}>
            {!ready && <MatDrawing deals={shown} />}
            {box.frame && scene(box.frame, true)}
          </div>
          <p>
            Each house is a live deal. The further down, the longer since anyone spoke.
            {past.length > 0 && ` Off the mat: ${past.map((deal) => deal.address).join(", ")}.`}
          </p>
        </div>
      )}
    </aside>
  );
}
