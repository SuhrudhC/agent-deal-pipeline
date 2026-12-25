import { ATTENTION_ORDER } from "@/domain/attention";
import { daysBetween, type Day } from "@/domain/calendar";
import { isLive } from "@/domain/stages";
import type { DealView } from "./deal";

export interface Morning {
  /** Live deals that need a hand. */
  toDo: DealView[];
  /** Ended deals Daniel asked to be reminded about. */
  checkBack: DealView[];
  handled: DealView[];
  closingThisWeek: DealView[];
}

const rank = (deal: DealView) => ATTENTION_ORDER.indexOf(deal.reasons[0]!.kind);

/** Daniel's day, most urgent first. Equal urgency goes to the longest silence. */
export function morning(deals: readonly DealView[], today: Day): Morning {
  const flagged = deals
    .filter((deal) => deal.reasons.length > 0)
    .toSorted((a, b) => rank(a) - rank(b) || (b.silence?.days ?? 0) - (a.silence?.days ?? 0));
  return {
    toDo: flagged.filter((deal) => isLive(deal.facts.stage) && !deal.handledToday),
    checkBack: flagged.filter((deal) => !isLive(deal.facts.stage)),
    handled: deals.filter((deal) => deal.handledToday || deal.clearedToday),
    closingThisWeek: deals
      .filter((deal) => isClosingWithin(deal, today, 7))
      .toSorted((a, b) => a.facts.closingOn!.localeCompare(b.facts.closingOn!)),
  };
}

export function isClosingWithin(deal: DealView, today: Day, days: number): boolean {
  if (deal.facts.stage !== "under_contract" || !deal.facts.closingOn) return false;
  return daysBetween(today, deal.facts.closingOn) <= days;
}
