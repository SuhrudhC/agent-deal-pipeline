"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export interface Press {
  held: boolean;
  /** Pixels dragged since the press began. */
  drag: RefObject<{ x: number; y: number }>;
}

/** Pressing one of these does its own job, not ours. */
const CONTROLS = "a, button, input, select, textarea, summary, label, [data-no-press]";
/** How far a finger may wander and still be holding. */
const FINGER_SLACK = 10;
/** A click is not a hold. */
const HOLD_AFTER_MS = 300;

/**
 * Press and hold, anywhere on `area` with a mouse, on `button` by any means, and with a finger on
 * the parts marked `data-hold`. A finger that moves before the hold begins is scrolling.
 */
export function usePress(area: RefObject<HTMLElement | null>, button: RefObject<HTMLElement | null>, enabled = true): Press {
  const [held, setHeld] = useState(false);
  const drag = useRef({ x: 0, y: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const holding = useRef(false);

  const begin = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      holding.current = true;
      setHeld(true);
    }, HOLD_AFTER_MS);
  }, []);
  const end = useCallback(() => {
    holding.current = false;
    clearTimeout(timer.current);
    drag.current = { x: 0, y: 0 };
    setHeld(false);
  }, []);

  useEffect(() => {
    if (!enabled) return end();
    let from: { x: number; y: number } | null = null;
    let finger = false;
    const down = (event: PointerEvent) => {
      const target = event.target as Element;
      const onButton = button.current?.contains(target) ?? false;
      const mouse = event.pointerType === "mouse";
      const onArea = (area.current?.contains(target) ?? false) && !target.closest(CONTROLS) && (mouse || target.closest("[data-hold]") !== null);
      if (event.button !== 0 || event.ctrlKey || (!onButton && !onArea)) return;
      if (onArea && mouse) event.preventDefault();
      from = { x: event.clientX, y: event.clientY };
      finger = onArea && !mouse;
      begin();
    };
    const move = (event: PointerEvent) => {
      if (!from) return;
      const moved = { x: event.clientX - from.x, y: event.clientY - from.y };
      if (finger && !holding.current && Math.hypot(moved.x, moved.y) > FINGER_SLACK) return up();
      drag.current = moved;
    };
    const up = () => {
      if (!from) return;
      from = null;
      end();
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        up();
        return end();
      }
      if (event.target !== button.current || event.repeat || (event.key !== " " && event.key !== "Enter")) return;
      event.preventDefault();
      begin();
    };
    const keyUp = (event: KeyboardEvent) => {
      if (event.target === button.current) end();
    };
    /** A long press on a phone would open a menu. Anywhere else a menu ends the hold. */
    const menu = (event: Event) => {
      if (from && finger) event.preventDefault();
      else up();
    };
    // Once a finger is holding, the page stays where it is.
    const stay = (event: Event) => {
      if (holding.current && event.cancelable) event.preventDefault();
    };
    const parts = area.current?.querySelectorAll("[data-hold]") ?? [];
    for (const part of parts) part.addEventListener("touchmove", stay, { passive: false });
    const element = button.current;
    // A long press on a phone would open its own menu.
    const noMenu = (event: Event) => event.preventDefault();
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", up);
    window.addEventListener("contextmenu", menu);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    element?.addEventListener("blur", end);
    element?.addEventListener("contextmenu", noMenu);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", up);
      window.removeEventListener("contextmenu", menu);
      for (const part of parts) part.removeEventListener("touchmove", stay);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      element?.removeEventListener("blur", end);
      element?.removeEventListener("contextmenu", noMenu);
    };
  }, [area, button, begin, end, enabled]);

  return { held, drag };
}

/** Counts days for as long as `held` stays true, then goes back to none. */
export function useDaysPassing(held: boolean, most: number, everyMs: number): number {
  const [days, setDays] = useState(0);
  useEffect(() => {
    if (!held) return;
    setDays(1);
    const tick = setInterval(() => setDays((count) => Math.min(count + 1, most)), everyMs);
    return () => {
      clearInterval(tick);
      setDays(0);
    };
  }, [held, most, everyMs]);
  return days;
}
