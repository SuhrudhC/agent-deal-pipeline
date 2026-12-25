import { daysBetween, workingDaysBetween, type Day } from "./calendar";
import { CONTRACT_ITEMS, type DealFacts } from "./deal";
import { FINAL_WEEK, STAGE_LABEL, STAGE_LIMITS, isLive, type LiveStage } from "./stages";

/** Most urgent first. The order is the ranking. */
export const ATTENTION_ORDER = [
  "contract_late",
  "closing_now",
  "new_not_called",
  "overdue",
  "question",
  "not_answering",
  "kept_pushing",
  "quiet",
  "closing_soon",
  "due_today",
  "stuck",
  "check_back",
] as const;

export type AttentionKind = (typeof ATTENTION_ORDER)[number];

export interface AttentionReason {
  kind: AttentionKind;
  text: string;
}

const MISSES_BEFORE_FLAG = 3;
const PUSHES_BEFORE_FLAG = 3;
const CLOSING_NOW_DAYS = 1;
const CLOSING_SOON_DAYS = 3;
const CONTRACT_ITEM_SOON_DAYS = 2;

const days = (count: number) => `${count} day${count === 1 ? "" : "s"}`;
const inDays = (count: number) =>
  count === 0 ? "today" : count === 1 ? "tomorrow" : `in ${days(count)}`;

export function quietLimit(deal: DealFacts, stage: LiveStage, today: Day): number {
  const finalWeek =
    stage === "under_contract" &&
    deal.closingOn !== null &&
    daysBetween(today, deal.closingOn) <= FINAL_WEEK.withinDays;
  return finalWeek ? FINAL_WEEK.quietDays : STAGE_LIMITS[stage].quietDays;
}

export function quietDays(deal: DealFacts, today: Day): number {
  const start = [deal.lastContactOn, deal.reopenedOn]
    .filter((day) => day !== null)
    .reduce((latest, day) => (day > latest ? day : latest), deal.createdOn);
  return workingDaysBetween(start, today);
}

/** How much silence this deal is allowed right now. Null while waiting on the seller. */
export function silenceAllowance(deal: DealFacts, stage: LiveStage, today: Day): number | null {
  const limit = quietLimit(deal, stage, today);
  const hasPlan = deal.nextStep !== null && deal.nextStep.due >= today;
  if (hasPlan && deal.nextStep?.waiting) return null;
  return hasPlan ? limit * 2 : limit;
}

/** Every reason a deal needs a hand, most urgent first. Empty means it is fine. */
export function attentionFor(deal: DealFacts, today: Day): AttentionReason[] {
  if (deal.stage === "fell_apart") {
    const checkBack = deal.fellApart?.checkBackOn;
    return checkBack && checkBack <= today
      ? [{ kind: "check_back", text: "You asked to check back on this one" }]
      : [];
  }
  if (!isLive(deal.stage)) return [];

  const found = [
    contractLate(deal, today),
    closingNow(deal, today),
    newNotCalled(deal),
    overdue(deal, today),
    question(deal),
    notAnswering(deal),
    keptPushing(deal),
    quiet(deal, deal.stage, today),
    closingSoon(deal, today),
    dueToday(deal, today),
    stuck(deal, deal.stage, today),
  ];
  return found.filter((reason) => reason !== null);
}

/**
 * Dealt with today: tried the seller and planned what comes next.
 * A late contract item or an open question stays put, because a call does not settle either.
 */
export function isHandledToday(deal: DealFacts, today: Day): boolean {
  if (!isLive(deal.stage) || contractLate(deal, today) || deal.openQuestion !== null) return false;
  return deal.lastTouchOn === today && deal.nextStep !== null && deal.nextStep.due > today;
}

type Check = AttentionReason | null;

function contractLate(deal: DealFacts, today: Day): Check {
  if (deal.stage !== "under_contract") return null;
  if (deal.closingOn !== null && deal.closingOn < today) {
    const late = daysBetween(deal.closingOn, today);
    return { kind: "contract_late", text: `Closing date passed ${days(late)} ago` };
  }
  const late = deal.contractItems
    .filter((item) => !item.done && item.due < today)
    .sort((a, b) => a.due.localeCompare(b.due))[0];
  if (!late) return null;
  return {
    kind: "contract_late",
    text: `${CONTRACT_ITEMS[late.kind]} is ${days(daysBetween(late.due, today))} late`,
  };
}

function closingNow(deal: DealFacts, today: Day): Check {
  if (deal.stage !== "under_contract" || deal.closingOn === null) return null;
  const left = daysBetween(today, deal.closingOn);
  if (left < 0 || left > CLOSING_NOW_DAYS) return null;
  return { kind: "closing_now", text: `Closes ${inDays(left)}` };
}

function newNotCalled(deal: DealFacts): Check {
  if (deal.stage !== "lead" || deal.touchCount > 0) return null;
  return { kind: "new_not_called", text: "New lead, nobody has called yet" };
}

function overdue(deal: DealFacts, today: Day): Check {
  if (deal.nextStep === null) return { kind: "overdue", text: "No next step set" };
  if (deal.nextStep.due >= today) return null;
  const late = daysBetween(deal.nextStep.due, today);
  return { kind: "overdue", text: `${deal.nextStep.what}: ${days(late)} overdue` };
}

function question(deal: DealFacts): Check {
  if (deal.openQuestion === null) return null;
  return { kind: "question", text: `Priya asked: ${deal.openQuestion}` };
}

function notAnswering(deal: DealFacts): Check {
  if (deal.missedInARow < MISSES_BEFORE_FLAG) return null;
  return { kind: "not_answering", text: `${deal.missedInARow} tries in a row, no answer` };
}

function keptPushing(deal: DealFacts): Check {
  if (deal.pushesSinceContact < PUSHES_BEFORE_FLAG) return null;
  return { kind: "kept_pushing", text: `Pushed ${deal.pushesSinceContact} times without talking` };
}

/** How quiet a deal is on a day, against what it is allowed. The list and the picture both use this. */
export interface Silence {
  days: number;
  /** Null while the seller asked for time, when silence does not count. */
  limit: number | null;
  /** A next step is still ahead, so the limit is doubled. */
  booked?: boolean;
}

export const silenceOn = (deal: DealFacts, stage: LiveStage, day: Day): Silence => ({
  days: quietDays(deal, day),
  limit: silenceAllowance(deal, stage, day),
  booked: deal.nextStep !== null && deal.nextStep.due >= day,
});

export const isPastLimit = ({ days: silent, limit }: Silence): boolean => limit !== null && silent > limit;

function quiet(deal: DealFacts, stage: LiveStage, today: Day): Check {
  const silence = silenceOn(deal, stage, today);
  const silent = silence.days;
  if (!isPastLimit(silence)) return null;
  return { kind: "quiet", text: `Nobody has spoken for ${silent} working day${silent === 1 ? "" : "s"}` };
}

function closingSoon(deal: DealFacts, today: Day): Check {
  if (deal.stage !== "under_contract") return null;
  if (deal.closingOn !== null) {
    const left = daysBetween(today, deal.closingOn);
    if (left > CLOSING_NOW_DAYS && left <= CLOSING_SOON_DAYS) {
      return { kind: "closing_soon", text: `Closes ${inDays(left)}` };
    }
  }
  const soon = deal.contractItems
    .filter((item) => !item.done && item.due >= today)
    .sort((a, b) => a.due.localeCompare(b.due))[0];
  if (!soon || daysBetween(today, soon.due) > CONTRACT_ITEM_SOON_DAYS) return null;
  return {
    kind: "closing_soon",
    text: `${CONTRACT_ITEMS[soon.kind]} due ${inDays(daysBetween(today, soon.due))}`,
  };
}

function dueToday(deal: DealFacts, today: Day): Check {
  if (deal.nextStep?.due !== today) return null;
  return { kind: "due_today", text: `${deal.nextStep.what} today` };
}

function stuck(deal: DealFacts, stage: LiveStage, today: Day): Check {
  const limit = STAGE_LIMITS[stage].stageDays;
  const inStage = daysBetween(deal.stageSince, today);
  if (limit === null || inStage <= limit) return null;
  if (deal.keepUntil !== null && deal.keepUntil >= today) return null;
  return { kind: "stuck", text: `${days(inStage)} in ${STAGE_LABEL[stage]}` };
}
