"use client";

import Link from "next/link";
import { useState } from "react";
import type { Day } from "@/domain/calendar";
import { STAGE_LABEL } from "@/domain/stages";
import type { DealView } from "@/view/deal";
import { relativeDay } from "@/view/format";
import { ReasonIcon } from "./icons";
import { TouchForm } from "./TouchForm";
import { useChange } from "./useChange";

/** One line of Daniel's morning. Opens in place, so handling a deal never loses the list. */
export function MorningRow({ deal, today }: { deal: DealView; today: Day }) {
  const [open, setOpen] = useState(false);
  const [top, ...more] = deal.reasons;
  if (!top) return null;
  return (
    <li className={`row ${top.kind === "contract_late" ? "late" : ""}`}>
      <div className="row-head">
        <span className="row-icon">
          <ReasonIcon kind={top.kind} />
        </span>
        <div className="row-text">
          <p className="row-reason">
            {top.text}
            {more.length > 0 && <span className="more"> and {more.length} more</span>}
          </p>
          <p className="row-who">
            <Link href={`/deal/${deal.id}`}>{deal.address}</Link>, {deal.seller}
          </p>
          <p className="row-stage">
            {STAGE_LABEL[deal.facts.stage]}
            {deal.facts.nextStep && `. Next: ${deal.facts.nextStep.what}, ${relativeDay(deal.facts.nextStep.due, today)}`}
          </p>
        </div>
        {deal.silence ? (
          <button className="button" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Close" : "Log it"}
          </button>
        ) : (
          <Link className="button" href={`/deal/${deal.id}`}>
            Open
          </Link>
        )}
      </div>
      {open && <TouchForm deal={deal} today={today} onSaved={() => setOpen(false)} />}
    </li>
  );
}

/** `linked` is false for a teammate's deal, which Daniel can see but not open. */
export function PlainRow({ deal, detail, linked = true }: { deal: DealView; detail: string; linked?: boolean }) {
  const top = deal.reasons[0];
  const inner = (
    <>
      <span className="row-icon">{top && <ReasonIcon kind={top.kind} />}</span>
      <span className="row-text">
        <span className="row-reason">{deal.address}</span>
        <span className="row-stage">{detail}</span>
      </span>
    </>
  );
  return (
    <li className={`row plain ${top?.kind === "contract_late" ? "late" : ""}`}>
      {linked ? (
        <Link href={`/deal/${deal.id}`} className="row-head">
          {inner}
        </Link>
      ) : (
        <div className="row-head">{inner}</div>
      )}
    </li>
  );
}

export function UndoButton({ deal, label = "Undo" }: { deal: DealView; label?: string }) {
  const { send, pending, problems } = useChange(deal);
  if (deal.undoable === null) return null;
  const target = deal.undoable;
  return (
    <>
      <button className="link" disabled={pending} onClick={() => send({ type: "undone", target })}>
        {pending ? "Undoing" : label}
      </button>
      {problems.form && <span className="problem">{problems.form}</span>}
    </>
  );
}

export function HandledRow({ deal, today }: { deal: DealView; today: Day }) {
  const step = deal.facts.nextStep;
  return (
    <li className="handled">
      <span>
        <Link href={`/deal/${deal.id}`}>{deal.address}</Link>
        {step && `. ${step.what}, ${relativeDay(step.due, today)}`}
      </span>
      <UndoButton deal={deal} />
    </li>
  );
}
