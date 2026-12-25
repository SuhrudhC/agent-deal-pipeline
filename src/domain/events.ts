import { addDays, daysBetween, type Day } from "./calendar";
import type { ContractItem, ContractItemKind, DealFacts, NextStep } from "./deal";
import { isLive } from "./stages";
import type { MoveRequest } from "./transitions";

export type Channel = "call" | "text" | "email" | "visit";
export type TouchOutcome = "reached" | "no_answer" | "they_contacted_us";
export type Actor = "agent" | "manager";

export type Created = { type: "created"; askingPrice: number; nextStep: NextStep };

/** What someone can do to a deal once it exists. */
export type DealAction =
  | { type: "touched"; channel: Channel; outcome: TouchOutcome; note?: string; nextStep: NextStep }
  | { type: "next_step_set"; nextStep: NextStep }
  | ({ type: "moved" } & MoveRequest)
  | { type: "noted"; text: string }
  | { type: "offer_revised"; offerPrice: number }
  | { type: "closing_changed"; closingOn: Day; reason: string }
  | { type: "contract_item_set"; kind: ContractItemKind; due: Day; done: boolean }
  | { type: "kept"; until: Day; reason: string }
  | { type: "question_asked"; text: string }
  | { type: "question_answered"; text: string }
  /** `target` is the seq of the event being undone. */
  | { type: "undone"; target: number };

export type DealEvent = (Created | DealAction) & { seq: number; on: Day; actor: Actor };

/** Events that still count: undone ones, and the undos themselves, are left out. */
export function effectiveEvents(events: readonly DealEvent[]): DealEvent[] {
  const undone = new Set(events.flatMap((event) => (event.type === "undone" ? [event.target] : [])));
  return events.filter((event) => event.type !== "undone" && !undone.has(event.seq));
}

/** A deal's current state is nothing more than its history, replayed. */
export function replay(events: readonly DealEvent[]): DealFacts {
  const [first, ...rest] = effectiveEvents(events);
  if (first?.type !== "created") throw new Error("A deal's history must start with its creation.");
  return rest.reduce(applyEvent, startDeal(first));
}

function startDeal(event: Created & { on: Day }): DealFacts {
  return {
    stage: "lead",
    createdOn: event.on,
    stageSince: event.on,
    lastContactOn: null,
    reopenedOn: null,
    touchCount: 0,
    lastTouchOn: null,
    missedInARow: 0,
    nextStep: event.nextStep,
    pushesSinceContact: 0,
    waitedSinceContact: false,
    keepUntil: null,
    askingPrice: event.askingPrice,
    offerPrice: null,
    agreedPrice: null,
    closingOn: null,
    contractItems: [],
    openQuestion: null,
    fellApart: null,
  };
}

function applyEvent(deal: DealFacts, event: DealEvent): DealFacts {
  switch (event.type) {
    case "touched":
      return planNext(applyTouch(deal, event), event.nextStep);
    case "next_step_set": {
      const pushed = deal.nextStep !== null && event.nextStep.due > deal.nextStep.due;
      const pushes = deal.pushesSinceContact + (pushed ? 1 : 0);
      return planNext({ ...deal, pushesSinceContact: pushes }, event.nextStep);
    }
    case "moved":
      return applyMove(deal, event);
    case "offer_revised":
      return { ...deal, offerPrice: event.offerPrice };
    case "closing_changed":
      return moveClosing(deal, event.closingOn, event.on);
    case "contract_item_set": {
      const { kind, due, done } = event;
      const others = deal.contractItems.filter((item) => item.kind !== kind);
      return { ...deal, contractItems: [...others, { kind, due, done }] };
    }
    case "kept":
      return { ...deal, keepUntil: event.until };
    case "question_asked":
      return { ...deal, openQuestion: event.text };
    case "question_answered":
      return { ...deal, openQuestion: null };
    case "noted":
    case "created":
    case "undone":
      return deal;
  }
}

function applyTouch(
  deal: DealFacts,
  event: Extract<DealEvent, { type: "touched" }>,
): DealFacts {
  const tried = { ...deal, touchCount: deal.touchCount + 1, lastTouchOn: event.on };
  if (event.outcome === "no_answer") return { ...tried, missedInARow: deal.missedInARow + 1 };
  return {
    ...tried,
    lastContactOn: event.on,
    missedInARow: 0,
    pushesSinceContact: 0,
    waitedSinceContact: false,
  };
}

function planNext(deal: DealFacts, nextStep: NextStep): DealFacts {
  return {
    ...deal,
    nextStep,
    waitedSinceContact: deal.waitedSinceContact || nextStep.waiting === true,
  };
}

function applyMove(deal: DealFacts, event: Extract<DealEvent, { type: "moved" }>): DealFacts {
  const moved: DealFacts = {
    ...deal,
    ...contractTerms(deal, event),
    stage: event.to,
    stageSince: event.on,
    keepUntil: null,
    offerPrice: event.offerPrice ?? deal.offerPrice,
    fellApart: null,
  };
  if (event.to === "fell_apart") {
    if (!isLive(deal.stage) || !event.fellApartReason) return deal;
    return {
      ...moved,
      nextStep: null,
      fellApart: {
        reason: event.fellApartReason,
        from: deal.stage,
        checkBackOn: event.checkBackOn ?? null,
      },
    };
  }
  if (event.to === "closed") return { ...moved, nextStep: null };

  const planned = event.nextStep ? planNext(moved, event.nextStep) : moved;
  const reopened = deal.stage === "fell_apart" ? startAfresh(planned, event.on) : planned;
  if (event.to !== "under_contract" || !reopened.closingOn) return reopened;
  return { ...reopened, contractItems: suggestedItems(event.on, reopened.closingOn) };
}

/** Only signing sets contract terms, and going back to talking tears them up. */
function contractTerms(
  deal: DealFacts,
  event: Extract<DealEvent, { type: "moved" }>,
): Pick<DealFacts, "agreedPrice" | "closingOn" | "contractItems"> {
  const { agreedPrice, closingOn, contractItems } = deal;
  if (event.to === "under_contract") {
    return {
      agreedPrice: event.agreedPrice ?? agreedPrice,
      closingOn: event.closingOn ?? closingOn,
      contractItems,
    };
  }
  if (isLive(event.to)) return { agreedPrice: null, closingOn: null, contractItems: [] };
  return { agreedPrice, closingOn, contractItems };
}

/** A reopened deal is not blamed for silence, misses or pushes from before it fell apart. */
function startAfresh(deal: DealFacts, on: Day): DealFacts {
  return {
    ...deal,
    reopenedOn: on,
    missedInARow: 0,
    pushesSinceContact: 0,
    waitedSinceContact: deal.nextStep?.waiting === true,
  };
}

const SET_BY_CLOSING: readonly ContractItemKind[] = ["title_clear", "buyer_confirmed"];

/** Dates counted back from closing move with it. Nothing planned is left stranded after it. */
function moveClosing(deal: DealFacts, closingOn: Day, on: Day): DealFacts {
  const shift = deal.closingOn === null ? 0 : daysBetween(deal.closingOn, closingOn);
  const { nextStep } = deal;
  return {
    ...deal,
    closingOn,
    nextStep: nextStep && nextStep.due > closingOn ? { ...nextStep, due: closingOn } : nextStep,
    contractItems: deal.contractItems.map((item) => {
      if (item.done || !SET_BY_CLOSING.includes(item.kind)) return item;
      const due = addDays(item.due, shift);
      return { ...item, due: due < on ? on : due };
    }),
  };
}

/** Starting dates for a new contract. Suggestions only: Daniel corrects them to match the paper. */
export function suggestedItems(signedOn: Day, closingOn: Day): ContractItem[] {
  const within = (day: Day) => (day < signedOn ? signedOn : day > closingOn ? closingOn : day);
  return [
    { kind: "earnest_money", due: within(addDays(signedOn, 3)), done: false },
    { kind: "inspection_end", due: within(addDays(signedOn, 7)), done: false },
    { kind: "title_clear", due: within(addDays(closingOn, -5)), done: false },
    { kind: "buyer_confirmed", due: within(addDays(closingOn, -5)), done: false },
  ];
}
