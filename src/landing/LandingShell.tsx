"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Guard } from "@/scene/Guard";
import type { View } from "@/scene/LandingScene";
import { useDaysPassing, usePress } from "@/scene/usePress";
import { HoldContext } from "./HoldButton";

const LandingScene = dynamic(() => import("@/scene/LandingScene"), { ssr: false });

/** What silence feels like, one day at a time. */
const WORDS = ["Quiet", "Quieter", "At the limit", "Past the limit", "Slipping", "Gone"];
const DAY_MS = 780;
const BACK_MS = 1300;

/** Which window onto the scene is in the middle of the screen, or null while paper covers it. */
function useView(root: React.RefObject<HTMLElement | null>): View | null {
  const [view, setView] = useState<View | null>("hero");
  useEffect(() => {
    const open = new Map<Element, boolean>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) open.set(entry.target, entry.isIntersecting);
        const [first] = [...open].filter(([, on]) => on);
        setView(((first?.[0] as HTMLElement | undefined)?.dataset.view as View | undefined) ?? null);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const section of root.current?.querySelectorAll("[data-view]") ?? []) watch.observe(section);
    return () => watch.disconnect();
  }, [root]);
  return view;
}

/**
 * Holds the scene behind the page. Press and hold anywhere on it and days pass: the page clears,
 * and every deal slides down its strip. Letting go is the phone call that brings them back.
 */
export function LandingShell({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const show = useCallback(() => setReady(true), []);
  const hide = useCallback(() => setReady(false), []);
  const view = useView(root);
  const canHold = view === "hero" || view === "all";
  const press = usePress(area, button, canHold);
  const days = useDaysPassing(press.held, WORDS.length, DAY_MS);
  const [called, setCalled] = useState(false);

  // Letting go is the call, if the hold was long enough to miss anyone and did not end by scrolling away.
  const passed = useRef(0);
  useEffect(() => {
    if (press.held) {
      passed.current = days;
      setCalled(false);
      return;
    }
    const missed = passed.current;
    passed.current = 0;
    if (missed >= 2 && canHold) setCalled(true);
    // `days` falls back to 0 after `held` does, and must not start this again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [press.held, press.held && days]);

  // Counted from when it is on screen, so a slow device still shows it.
  useEffect(() => {
    if (!called) return;
    const timer = setTimeout(() => setCalled(false), BACK_MS);
    return () => clearTimeout(timer);
  }, [called]);

  const holdable = useRef(canHold);
  useEffect(() => {
    holdable.current = canHold;
    if (!canHold && ring.current) ring.current.dataset.on = "false";
  }, [canHold]);

  // The ring trails the mouse over the open scene, and hides over anything with its own job.
  useEffect(() => {
    const follow = (event: PointerEvent) => {
      const element = ring.current;
      if (!element || event.pointerType !== "mouse") return;
      const target = event.target as Element;
      const open = holdable.current && (area.current?.contains(target) ?? false) && !target.closest("a, button, summary");
      element.dataset.on = String(open);
      element.style.translate = `${event.clientX}px ${event.clientY}px`;
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, []);

  const word = press.held ? WORDS[days - 1] : called ? "Back on top" : null;
  return (
    <main className="landing" ref={root} data-quiet={press.held ? "held" : called ? "called" : undefined}>
      <div className="scene" aria-hidden="true">
        <div className="scene-photo" />
        <div className={`scene-stage ${ready ? "ready" : ""}`}>
          <Guard onFail={hide}>
            <LandingScene root={root} view={view} days={days} press={press} onReady={show} onLost={hide} />
          </Guard>
        </div>
      </div>
      <HoldContext value={{ button, hidden: view !== "hero" }}>
        <div ref={area}>{children}</div>
      </HoldContext>
      <div className="hold-ring" ref={ring} aria-hidden="true" data-held={press.held || undefined}>
        <svg viewBox="0 0 96 96" width="96" height="96">
          <circle cx="48" cy="48" r="44" />
          <circle cx="48" cy="48" r="44" className="hold-progress" pathLength={1} style={{ strokeDashoffset: 1 - days / WORDS.length }} />
        </svg>
        <span>Hold</span>
      </div>
      <p className="unseen" role="status">
        {press.held ? "Days are passing and nobody is calling. The deals slide past their limits." : called ? "Every deal is back on top." : ""}
      </p>
      <div className="hold-words" aria-hidden="true">
        {word && (
          <div key={word}>
            <strong>
              {[...word].map((letter, index) => (
                <span key={index} style={{ "--i": index } as React.CSSProperties}>
                  {letter}
                </span>
              ))}
            </strong>
            <p>{press.held ? `Day ${days}. Nobody has called.` : "You called."}</p>
          </div>
        )}
      </div>
    </main>
  );
}
