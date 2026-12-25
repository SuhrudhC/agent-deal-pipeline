"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Day } from "@/domain/calendar";
import { STAGE_LABEL } from "@/domain/stages";
import type { DealView } from "@/view/deal";
import { relativeDay } from "@/view/format";
import { ContractChecklist, WordsForm } from "./DealActions";
import { ReasonIcon } from "./icons";
import { TouchForm } from "./TouchForm";
import { useChange } from "./useChange";

/** One line of Daniel's morning. Opens in place, so handling a deal never loses the list. */
export function MorningRow({ deal, today, saved, onSaved }: { deal: DealView; today: Day; saved: boolean; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [top, ...more] = deal.reasons;
  if (!top) return null;
  const done = () => {
    setOpen(false);
    onSaved();
  };
  const fixing = top.kind === "contract_late";
  const answering = top.kind === "question";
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
        <button className="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Close" : fixing ? "Fix it" : answering ? "Answer" : "Log it"}
        </button>
      </div>
      {saved && !open && <SavedNotice>Saved. It stays here: {top.text}.</SavedNotice>}
      {open && (
        <div className="row-open">
          {answering && (
            <WordsForm deal={deal} type="question_answered" label="Your answer" button="Answer Priya" onSaved={done} />
          )}
          {fixing && <ContractChecklist deal={deal} today={today} readOnly={false} onSaved={done} />}
          {!answering && <TouchForm deal={deal} today={today} onSaved={done} />}
        </div>
      )}
    </li>
  );
}

/** Says a change was kept, and takes the keyboard and screen reader to it. */
export function SavedNotice({ children }: { children: ReactNode }) {
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => notice.current?.focus(), []);
  return (
    <div className="saved" role="status" tabIndex={-1} ref={notice}>
      {children}
    </div>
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
