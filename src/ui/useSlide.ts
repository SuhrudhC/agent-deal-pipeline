"use client";

import { animate } from "animejs";
import { useLayoutEffect, useRef } from "react";

/** When a list changes order, its rows slide to their new places instead of jumping. */
export function useSlide<T extends HTMLElement>(order: string) {
  const list = useRef<T>(null);
  const before = useRef<{ order: string; tops: Map<string, number> }>({ order, tops: new Map() });
  useLayoutEffect(() => {
    const rows = [...(list.current?.children ?? [])] as HTMLElement[];
    const tops = new Map(rows.map((row) => [row.dataset.row ?? "", row.offsetTop]));
    const old = before.current;
    before.current = { order, tops };
    if (old.order === order || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const row of rows) {
      const was = old.tops.get(row.dataset.row ?? "");
      const moved = was === undefined ? 0 : was - row.offsetTop;
      if (was === undefined) animate(row, { opacity: [0, 1], duration: 300, ease: "out(3)" });
      else if (Math.abs(moved) > 1) {
        // Cleared at the end, because a leftover transform would trap what opens inside the row.
        animate(row, { translateY: [moved, 0], duration: 520, ease: "out(4)", onComplete: () => row.style.removeProperty("transform") });
      }
    }
  });
  return list;
}
