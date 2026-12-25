"use client";

import dynamic from "next/dynamic";
import { useParams, usePathname } from "next/navigation";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import type { AgentId } from "@/domain/agents";
import type { AttentionReason } from "@/domain/attention";
import type { Actor } from "@/domain/events";
import { MatDrawing } from "./MatDrawing";
import type { MatDeal } from "./placement";

export interface MatDealView extends MatDeal {
  agent: AgentId;
  agentName: string;
  address: string;
  reason: AttentionReason | null;
  /** Null when this person may see the deal but not open it. */
  href: `/deal/${string}` | null;
}

const MatScene = dynamic(() => import("./MatScene"), { ssr: false });

/** Wide enough for the mat to sit beside the list. Matches the breakpoint in globals.css. */
const WIDE = "(min-width: 1000px)";

/** If the 3D fails for any reason, the flat drawing stays and the app carries on. */
class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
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

export function MatPanel({ deals, role }: { deals: MatDealView[]; role: Actor }) {
  const path = usePathname();
  const { id } = useParams<{ id?: string }>();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [ready, setReady] = useState(false);
  const everyone = role === "manager" || path === "/team";
  const shown = everyone ? deals : deals.filter((deal) => deal.agent === "daniel");

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      setSize(window.matchMedia(WIDE).matches && width > 0 ? { width, height } : null);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const past = shown.filter((deal) => deal.days > deal.limit).length;
  return (
    <aside className="mat" aria-label="The mat">
      <div className="mat-stage" ref={box}>
        {!ready && <MatDrawing deals={shown} />}
        {size && (
          <Guard onFail={() => setReady(false)}>
            <MatScene
              deals={shown}
              selected={id ? decodeURIComponent(id) : null}
              size={size}
              onReady={() => setReady(true)}
            />
          </Guard>
        )}
      </div>
      <p className="mat-key">
        Each block is a live deal. The further down, the longer since anyone spoke. {past} past the
        limit and off the mat.
      </p>
    </aside>
  );
}
