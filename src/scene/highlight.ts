"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/** The deal someone is pointing at, in the list or in the scene. Each lights up the other. */
let pointed: string | null = null;
const listeners = new Set<() => void>();

export function pointAt(id: string | null) {
  if (id === pointed) return;
  pointed = id;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const usePointedAt = () => useSyncExternalStore(subscribe, () => pointed, () => null);

/** Whether this one deal is pointed at, so a long list does not redraw for every row. */
export const useIsPointedAt = (id: string) => useSyncExternalStore(subscribe, () => pointed === id, () => false);

/** Where the reader's eye is while scrolling: a little above the middle of the window. */
const EYE = 0.42;

/** The row being read as the page scrolls, so the scene can follow along. Null at the top. */
export function useReadingAt(enabled: boolean): string | null {
  const [reading, setReading] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const find = () => {
      frame = 0;
      const eye = window.innerHeight * EYE;
      const row = [...document.querySelectorAll<HTMLElement>(".sheet [data-deal]")].find((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        return top <= eye && bottom >= eye;
      });
      setReading(window.scrollY < 80 ? null : (row?.dataset.deal ?? null));
    };
    const scrolled = () => {
      // A mouse left lying on a house should not hold on to it while someone reads on.
      pointAt(null);
      frame ||= requestAnimationFrame(find);
    };
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      window.removeEventListener("scroll", scrolled);
      cancelAnimationFrame(frame);
      setReading(null);
    };
  }, [enabled]);
  return reading;
}

export const pointing = (id: string) => ({
  "data-deal": id,
  onPointerEnter: () => pointAt(id),
  onPointerLeave: () => pointAt(null),
  onFocus: () => pointAt(id),
  onBlur: () => pointAt(null),
});

/** The deals a page is talking about. The scene dims the rest. Null means all of them. */
let lit: ReadonlySet<string> | null = null;

function light(ids: ReadonlySet<string> | null) {
  lit = ids;
  for (const listener of listeners) listener();
}

/** Dims every house that is not in `ids`, for as long as the page shows them. */
export function useLightOnly(ids: readonly string[] | null) {
  const key = ids && ids.join(" ");
  useEffect(() => {
    light(key === null ? null : new Set(key.split(" ")));
    return () => light(null);
  }, [key]);
}

export const useLit = () => useSyncExternalStore(subscribe, () => lit, () => null);
