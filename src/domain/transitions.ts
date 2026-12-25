import { addDays, type Day } from "./calendar";
import type { DealFacts, NextStep } from "./deal";
import { isLive, stageIndex, type FellApartReason, type LiveStage, type Stage } from "./stages";

export interface MoveRequest {
  to: Stage;
  /** Why it moved backward. */
  reason?: string;
  fellApartReason?: FellApartReason;
  checkBackOn?: Day;
  offerPrice?: number;
  agreedPrice?: number;
  closingOn?: Day;
  nextStep?: NextStep;
  funded?: boolean;
  /** Needed to reopen a deal whose seller asked us not to contact them. */
  theyContactedUs?: boolean;
}

export type MoveField =
  | "to"
  | "reason"
  | "fellApartReason"
  | "checkBackOn"
  | "offerPrice"
  | "agreedPrice"
  | "closingOn"
  | "nextStep"
  | "funded"
  | "theyContactedUs";

export type MoveProblems = Partial<Record<MoveField, string>>;

const MAX_WAIT_DAYS = 7;

const isPrice = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

/** What is still missing or wrong before a deal can move. Empty means it can. */
export function moveProblems(deal: DealFacts, move: MoveRequest, today: Day): MoveProblems {
  if (move.to === deal.stage) return { to: "It is already there." };
  if (move.to === "closed") return closeProblems(deal, move);
  if (move.to === "fell_apart") return endProblems(deal, move, today);
  if (deal.stage === "closed") {
    return move.to === "under_contract"
      ? entryProblems(deal, move, move.to, today)
      : { to: "A closed deal can only go back to Under contract." };
  }
  if (deal.stage === "fell_apart") return reopenProblems(deal, move, move.to, today);

  const problems = entryProblems(deal, move, move.to, today);
  const goingBack = stageIndex(move.to) < stageIndex(deal.stage);
  if (goingBack && !move.reason?.trim()) problems.reason = "Say why it moved back.";
  return problems;
}

export const canMove = (deal: DealFacts, move: MoveRequest, today: Day) =>
  Object.keys(moveProblems(deal, move, today)).length === 0;

function closeProblems(deal: DealFacts, move: MoveRequest): MoveProblems {
  if (deal.stage !== "under_contract") return { to: "Only a deal under contract can close." };
  return move.funded ? {} : { funded: "Confirm the money has arrived." };
}

function endProblems(deal: DealFacts, move: MoveRequest, today: Day): MoveProblems {
  if (!isLive(deal.stage)) return { to: "This deal has already ended." };
  const problems: MoveProblems = {};
  if (!move.fellApartReason) problems.fellApartReason = "Pick why it fell apart.";
  if (move.checkBackOn && move.checkBackOn <= today) {
    problems.checkBackOn = "Pick a later date.";
  }
  if (move.checkBackOn && move.fellApartReason === "do_not_contact") {
    problems.checkBackOn = "They asked us not to contact them.";
  }
  return problems;
}

function reopenProblems(
  deal: DealFacts,
  move: MoveRequest,
  to: LiveStage,
  today: Day,
): MoveProblems {
  if (to !== deal.fellApart?.from) return { to: "Reopen it to the stage it left." };
  const problems = entryProblems(deal, move, to, today);
  if (to === "under_contract" && !move.closingOn) problems.closingOn = "Set a new closing date.";
  if (deal.fellApart.reason === "do_not_contact" && !move.theyContactedUs) {
    problems.theyContactedUs = "They asked us not to contact them. Reopen only if they called us.";
  }
  return problems;
}

/** Everything a live stage needs, including what any skipped stage would have asked for. */
function entryProblems(
  deal: DealFacts,
  move: MoveRequest,
  to: LiveStage,
  today: Day,
): MoveProblems {
  const problems: MoveProblems = {};
  const offerPrice = move.offerPrice ?? deal.offerPrice;
  const agreedPrice = move.agreedPrice ?? deal.agreedPrice;
  const closingOn = move.closingOn ?? deal.closingOn;
  const nextStep = move.nextStep ?? (isLive(deal.stage) ? deal.nextStep : null);

  if (stageIndex(to) >= stageIndex("offer_out") && !isPrice(offerPrice)) {
    problems.offerPrice = "Enter our offer.";
  }
  if (to === "under_contract") {
    if (!isPrice(agreedPrice)) problems.agreedPrice = "Enter the agreed price.";
    if (!closingOn) problems.closingOn = "Set a closing date.";
    else if (closingOn < today) problems.closingOn = "Closing cannot be in the past.";
  }
  const step = nextStepProblem(
    { waitedSinceContact: deal.waitedSinceContact, closingOn: to === "under_contract" ? closingOn : null },
    nextStep,
    today,
    move.nextStep !== undefined,
  );
  if (step) problems.nextStep = step;
  return problems;
}

/** What is wrong with a next step, or null. `isNew` is false when an existing one is carried over. */
export function nextStepProblem(
  deal: Pick<DealFacts, "waitedSinceContact" | "closingOn">,
  step: NextStep | null,
  today: Day,
  isNew = true,
): string | null {
  if (!step?.what.trim()) return "Set the next step and a date.";
  if (step.due < today) return "The next step needs a date from today on.";
  const closingAhead = deal.closingOn !== null && deal.closingOn >= today;
  if (closingAhead && step.due > deal.closingOn!) return "The next step is after closing.";
  if (step.waiting && isNew) {
    if (deal.waitedSinceContact) return "You already waited once since you last spoke. Set a call.";
    if (step.due > addDays(today, MAX_WAIT_DAYS)) return "Waiting can run 7 days at most.";
  }
  return null;
}
