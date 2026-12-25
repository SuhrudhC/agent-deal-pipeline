"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Day } from "@/domain/calendar";
import { STAGE_LABEL } from "@/domain/stages";
import { pointing, useIsPointedAt } from "@/scene/highlight";
import type { DealView } from "@/view/deal";
import { relativeDay } from "@/view/format";
import { ContractChecklist, WordsForm } from "./DealActions";
import { ReasonIcon } from "./icons";
import { TouchForm } from "./TouchForm";
import { useChange } from "./useChange";

/** One deal in Daniel's morning: who, why, and the one thing to do. Opens in place, so handling it never loses the list. */
export function MorningRow({
  deal,
  today,
  first,
  saved,
  onSaved,
}: {
  deal: DealView;
  today: Day;
  /** The deal to start with is already open. */
  first: boolean;
  saved: boolean;
  onSaved: () => void;
}) {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const lit = useIsPointedAt(deal.id);
  const [top, ...more] = deal.reasons;
  if (!top) return null;
  const open = chosen ?? first;
  const done = () => {
    setChosen(null);
    onSaved();
  };
  const fixing = top.kind === "contract_late";
  const answering = top.kind === "question";
  return (
    <li className={`row ${first ? "first" : ""} ${fixing ? "late" : ""}`} data-row={deal.id} data-lit={lit || undefined} {...pointing(deal.id)}>
      <div className="row-head">
        <span className="row-icon">
          <ReasonIcon kind={top.kind} />
        </span>
        <div className="row-text">
          <p className="row-who">
            <Link href={`/deal/${deal.id}`}>{deal.address}</Link>, {deal.seller}
          </p>
          <p className="row-reason">
            {top.text}
            {more.length > 0 && <span className="more"> and {more.length} more</span>}
          </p>
          <p className="row-stage">
            {STAGE_LABEL[deal.facts.stage]}
            {deal.facts.nextStep && `. Next: ${deal.facts.nextStep.what}, ${relativeDay(deal.facts.nextStep.due, today)}`}
          </p>
        </div>
        <button className="button" aria-expanded={open} onClick={() => setChosen(!open)}>
          {open ? "Close" : fixing ? "Fix it" : answering ? "Answer" : "Log a call"}
        </button>
      </div>
      {saved && !open && <SavedNotice>Saved. It stays here: {top.text}.</SavedNotice>}
      {open && (
        <div className="row-open">
          {answering && (
            <WordsForm deal={deal} type="question_answered" label="Your answer" button="Answer Priya" onSaved={done} />
          )}
          {fixing && (
            <>
              <ContractChecklist deal={deal} today={today} readOnly={false} brief onSaved={done} />
              <details>
                <summary>Log a call instead</summary>
                <TouchForm deal={deal} today={today} onSaved={done} />
              </details>
            </>
          )}
          {!answering && !fixing && <TouchForm deal={deal} today={today} onSaved={done} />}
          <Link className="link" href={`/deal/${deal.id}?show=text`}>
            Write {deal.seller.split(" ")[0]} a text instead
          </Link>
        </div>
      )}
    </li>
  );
}

/** A house going back up its strip, for when the big picture is off the screen. */
export function Climb() {
  return (
    <svg className="climb" viewBox="0 0 28 44" width="28" height="44" aria-hidden="true">
      <rect width="28" height="44" rx="4" />
      <path className="climb-limit" d="M0 27h28v4H0z" />
      <path className="climb-house" d="M8 14V9l6-5 6 5v5z" />
    </svg>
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
export function PlainRow({
  deal,
  detail,
  linked = true,
  from,
}: {
  deal: DealView;
  detail: string;
  linked?: boolean;
  /** The filters of the list it is in, so the deal can lead back to it. */
  from?: string;
}) {
  const top = deal.reasons[0];
  const lit = useIsPointedAt(deal.id);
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
    <li className={`row plain ${top?.kind === "contract_late" ? "late" : ""}`} data-lit={lit || undefined} {...pointing(deal.id)}>
      {linked ? (
        <Link href={`/deal/${deal.id}${from === undefined ? "" : `?from=${encodeURIComponent(from)}`}`} className="row-head">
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
