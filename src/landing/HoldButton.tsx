"use client";

import { createContext, useContext, type RefObject } from "react";

/** Lets the page place the hold button while the shell listens to it. */
export const HoldContext = createContext<{ button: RefObject<HTMLButtonElement | null>; hidden: boolean } | null>(null);

export function HoldButton() {
  const hold = useContext(HoldContext)!;
  return (
    <button ref={hold.button} className="hold-button" type="button" data-hidden={hold.hidden || undefined}>
      <span className="hold-mark" />
      Hold to see what silence does
    </button>
  );
}
