"use client";

import { createScope, type Timeline } from "animejs";
import { useEffect, useRef } from "react";

/**
 * Plays a looping timeline while its element is on screen. With reduced motion it shows the last
 * frame instead, so the picture still makes its point.
 */
export function useTimeline<T extends HTMLElement>(build: (root: T) => Timeline) {
  const root = useRef<T>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let timeline: Timeline | undefined;
    const scope = createScope({ root: element }).add(() => {
      timeline = build(element);
    });
    timeline?.pause();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timeline?.seek((timeline.labels.shown as number | undefined) ?? 0);
      return () => scope.revert();
    }
    const watch = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? timeline?.play() : timeline?.pause()), {
      threshold: 0.35,
    });
    watch.observe(element);
    return () => {
      watch.disconnect();
      scope.revert();
    };
    // The timeline is built once, from markup that does not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return root;
}
