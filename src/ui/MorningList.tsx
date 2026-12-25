"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import type { Day } from "@/domain/calendar";
import type { DealView } from "@/view/deal";
import { relativeDay } from "@/view/format";
import { MorningRow, SavedNotice, UndoButton } from "./DealRowItem";

const FIRST = 5;

/**
 * Daniel's morning as one list, so a row keeps what he typed when the order changes.
 * When a deal leaves the list, a notice with Undo takes its place.
 */
export function MorningList({ toDo, mine, today }: { toDo: DealView[]; mine: DealView[]; today: Day }) {
  const [saved, setSaved] = useState<{ id: string; at: number; version: number } | null>(null);
  const left = saved && !toDo.some((deal) => deal.id === saved.id) ? mine.find((deal) => deal.id === saved.id) : undefined;
  const step = left?.facts.nextStep;
  const notice = left && saved && (
    <li className="row" key="saved">
      <SavedNotice key={`${saved.id} ${saved.version}`}>
        <span>
          Saved. {left.address} is off your list.
          {step && ` Next: ${step.what}, ${relativeDay(step.due, today)}.`}
        </span>
        {step && (
          <Link className="link" href={`/deal/${left.id}?plan=1`}>
            Change next step
          </Link>
        )}
        <UndoButton deal={left} />
      </SavedNotice>
    </li>
  );
  return (
    <ol className="rows">
      {toDo.map((deal, index) => (
        <Fragment key={deal.id}>
          {saved?.at === index && notice}
          {index === FIRST && (
            <li className="rows-break">
              <h2>After that</h2>
            </li>
          )}
          <MorningRow
            deal={deal}
            today={today}
            // Only right after the save: not before the new list arrives, and not after an undo.
            saved={saved?.id === deal.id && deal.version === saved.version + 1}
            onSaved={() => setSaved({ id: deal.id, at: index, version: deal.version })}
          />
        </Fragment>
      ))}
      {saved && saved.at >= toDo.length && notice}
    </ol>
  );
}
