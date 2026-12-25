"use client";

import Link from "next/link";
import { useState } from "react";
import type { Day } from "@/domain/calendar";
import type { DealView } from "@/view/deal";
import { relativeDay } from "@/view/format";
import { Climb, MorningRow, SavedNotice, UndoButton } from "./DealRowItem";
import { useSlide } from "./useSlide";

/** Rows before the list takes a breath. */
const NEXT_FEW = 5;

/**
 * Daniel's morning as one list, so a row keeps what he typed when the order changes. The first
 * deal is open and ready. When a deal leaves, a notice with Undo takes its place.
 */
export function MorningList({ toDo, mine, today }: { toDo: DealView[]; mine: DealView[]; today: Day }) {
  const [saved, setSaved] = useState<{ id: string; at: number; version: number } | null>(null);
  const left = saved && !toDo.some((deal) => deal.id === saved.id) ? mine.find((deal) => deal.id === saved.id) : undefined;
  const list = useSlide<HTMLOListElement>(`${toDo.map((deal) => deal.id)} ${left?.id}`);
  const step = left?.facts.nextStep;
  const notice = left && saved && (
    <li key="saved" data-row="saved">
      <SavedNotice key={`${saved.id} ${saved.version}`}>
        {left.silence?.days === 0 && <Climb />}
        <span>
          Saved. {left.address} is off your list.
          {step && ` Next: ${step.what}, ${relativeDay(step.due, today)}.`}
        </span>
        {step && (
          <Link className="link" href={`/deal/${left.id}?show=plan`}>
            Change next step
          </Link>
        )}
        <UndoButton deal={left} />
      </SavedNotice>
    </li>
  );
  const heading = (index: number) => {
    const text = index === 0 ? "Do this first" : index === 1 ? "Then these" : index === NEXT_FEW ? "After that" : null;
    return (
      text && (
        <li key={text} data-row={text} className="rows-break">
          <h2>{text}</h2>
        </li>
      )
    );
  };
  return (
    <ol className="rows morning" ref={list}>
      {toDo.flatMap((deal, index) => [
        saved?.at === index && notice,
        heading(index),
        <MorningRow
          key={deal.id}
          deal={deal}
          today={today}
          first={index === 0}
          // Only right after the save: not before the new list arrives, and not after an undo.
          saved={saved?.id === deal.id && deal.version === saved.version + 1}
          onSaved={() => setSaved({ id: deal.id, at: index, version: deal.version })}
        />,
      ])}
      {saved && saved.at >= toDo.length && notice}
    </ol>
  );
}
