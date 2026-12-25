"use client";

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
  const [saved, setSaved] = useState<{ id: string; at: number; time: number } | null>(null);
  const left = saved && !toDo.some((deal) => deal.id === saved.id) ? mine.find((deal) => deal.id === saved.id) : undefined;
  const step = left?.facts.nextStep;
  const notice = left && saved && (
    <li className="row" key="saved">
      <SavedNotice key={saved.time}>
        <span>
          Saved. {left.address} is off your list.
          {step && ` Next: ${step.what}, ${relativeDay(step.due, today)}.`}
        </span>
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
            saved={saved?.id === deal.id}
            onSaved={() => setSaved({ id: deal.id, at: index, time: Date.now() })}
          />
        </Fragment>
      ))}
      {saved && saved.at >= toDo.length && notice}
    </ol>
  );
}
