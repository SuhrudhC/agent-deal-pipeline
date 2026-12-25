import type { Day } from "@/domain/calendar";
import { CONTRACT_ITEMS, type DealFacts } from "@/domain/deal";
import { effectiveEvents, type Channel, type DealEvent } from "@/domain/events";
import { FELL_APART_REASONS, STAGE_LABEL } from "@/domain/stages";
import { dollars, longDay, plural, relativeDay } from "./format";

export interface HistoryLine {
  seq: number;
  on: Day;
  by: string;
  title: string;
  quote: string | null;
  undone: boolean;
}

const REACHED: Record<Channel, string> = {
  call: "Reached by phone",
  text: "Reached by text",
  email: "Reached by email",
  visit: "Met in person",
};
const MISSED: Record<Channel, string> = {
  call: "Called, no answer",
  text: "Texted, no answer",
  email: "Emailed, no answer",
  visit: "Stopped by, nobody there",
};

/** Newest first. Undone entries stay, marked, so the record never quietly changes. */
export function historyLines(events: readonly DealEvent[], agentName: string): HistoryLine[] {
  const counted = new Set(effectiveEvents(events).map((event) => event.seq));
  return events
    .filter((event) => event.type !== "undone")
    .map((event) => ({
      seq: event.seq,
      on: event.on,
      by: event.actor === "manager" ? "Priya" : agentName,
      ...describe(event),
      undone: !counted.has(event.seq),
    }))
    .toReversed();
}

function describe(event: DealEvent): { title: string; quote: string | null } {
  const line = (title: string, quote: string | null = null) => ({ title, quote: quote || null });
  switch (event.type) {
    case "created":
      return line("Lead came in");
    case "touched":
      if (event.outcome === "they_contacted_us") return line("They contacted us", event.note);
      return line((event.outcome === "reached" ? REACHED : MISSED)[event.channel], event.note);
    case "next_step_set":
      return line(
        `${event.nextStep.waiting ? "Waiting on the seller" : "Next step"}: ${event.nextStep.what}, ${longDay(event.nextStep.due)}`,
      );
    case "moved": {
      const why = event.fellApartReason ? FELL_APART_REASONS[event.fellApartReason] : null;
      const price = event.agreedPrice ?? event.offerPrice;
      const amount = price ? ` at ${dollars(price)}` : "";
      return line(
        why ? `Fell apart: ${why}` : `Moved to ${STAGE_LABEL[event.to]}${amount}`,
        event.reason,
      );
    }
    case "noted":
      return line("Note", event.text);
    case "offer_revised":
      return line(`Our offer changed to ${dollars(event.offerPrice)}`);
    case "closing_changed":
      return line(`Closing moved to ${longDay(event.closingOn)}`, event.reason);
    case "contract_item_set":
      return line(
        event.done
          ? `${CONTRACT_ITEMS[event.kind]}: done`
          : `${CONTRACT_ITEMS[event.kind]}: due ${longDay(event.due)}`,
      );
    case "kept":
      return line(`Kept in this stage until ${longDay(event.until)}`, event.reason);
    case "question_asked":
      return line("Priya asked", event.text);
    case "question_answered":
      return line("Answered Priya", event.text);
    case "undone":
      return line("Undid the last action");
  }
}

/** Where a deal stands, in two or three sentences, for someone who was not there. */
export function whatHappened(events: readonly DealEvent[], deal: DealFacts, today: Day): string {
  const counted = effectiveEvents(events);
  const touches = counted.filter((event) => event.type === "touched");
  const spoke = touches.filter((event) => event.outcome !== "no_answer");
  const lastWords = spoke.findLast((event) => event.note);
  const contact =
    touches.length === 0
      ? "Nobody has called yet."
      : spoke.length === 0
        ? `${plural(touches.length, "try", "tries")}, no answer so far.`
        : `Spoke ${plural(spoke.length, "time")} in ${plural(touches.length, "try", "tries")}, last ${relativeDay(spoke.at(-1)!.on, today)}.`;
  return [
    `Came in ${relativeDay(deal.createdOn, today)}, in ${STAGE_LABEL[deal.stage]} since ${relativeDay(deal.stageSince, today)}.`,
    contact,
    lastWords?.note ? `Last word: “${lastWords.note}”` : null,
  ]
    .filter((part) => part !== null)
    .join(" ");
}
