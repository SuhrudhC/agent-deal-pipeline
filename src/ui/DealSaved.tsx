"use client";

import { useRef } from "react";
import type { DealView } from "@/view/deal";
import { Climb, SavedNotice, UndoButton } from "./DealRowItem";

/** Says what was just kept on this deal, once something has changed since the page was opened. */
export function DealSaved({ deal, what, undone, reached }: { deal: DealView; what: string; undone: boolean; reached: boolean }) {
  const opened = useRef(deal.version);
  if (deal.version === opened.current) return null;
  return (
    <SavedNotice key={deal.version}>
      {!undone && reached && <Climb />}
      <span>{undone ? "Undone." : `Saved. ${what}.`}</span>
      {!undone && <UndoButton deal={deal} />}
    </SavedNotice>
  );
}
