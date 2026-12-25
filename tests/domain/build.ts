import type { Day } from "../../src/domain/calendar";
import type { DealFacts } from "../../src/domain/deal";
import type { DealEvent } from "../../src/domain/events";
import type { actionProblems } from "../../src/domain/actions";
import { attentionFor } from "../../src/domain/attention";

/*
 * March 2026, used throughout:
 *   Mon 2, Tue 3, Wed 4, Thu 5, Fri 6, Sat 7, Sun 8 (clocks go forward), Mon 9 ...
 */

/** A quietly healthy lead, spoken to on Monday March 2. Override what matters. */
export function deal(over: Partial<DealFacts> = {}): DealFacts {
  return {
    stage: "lead",
    createdOn: "2026-03-02",
    stageSince: "2026-03-02",
    lastContactOn: "2026-03-02",
    reopenedOn: null,
    touchCount: 1,
    lastTouchOn: "2026-03-02",
    missedInARow: 0,
    nextStep: { what: "Call back", due: "2026-03-20" },
    pushesSinceContact: 0,
    waitedSinceContact: false,
    keepUntil: null,
    askingPrice: 200_000,
    offerPrice: null,
    agreedPrice: null,
    closingOn: null,
    contractItems: [],
    openQuestion: null,
    fellApart: null,
    ...over,
  };
}

/** Under contract, closing far off, nothing late. */
export function contract(over: Partial<DealFacts> = {}): DealFacts {
  return deal({
    stage: "under_contract",
    offerPrice: 150_000,
    agreedPrice: 160_000,
    closingOn: "2026-04-30",
    ...over,
  });
}

export function kinds(facts: DealFacts, today: Day): string[] {
  return attentionFor(facts, today).map((a) => a.kind);
}

export type Action = Parameters<typeof actionProblems>[1];
type Created = Omit<Extract<DealEvent, { type: "created" }>, "seq" | "on" | "actor">;
type Entry = [on: Day, action: Action | Created, actor?: "agent" | "manager"];

/** Numbers the events 1, 2, 3... Actor is the agent unless stated. */
export function history(...entries: Entry[]): DealEvent[] {
  return entries.map(
    ([on, action, actor = "agent"], i) => ({ ...action, seq: i + 1, on, actor }) as DealEvent,
  );
}

export const step = (due: Day, waiting?: boolean) =>
  waiting ? { what: "Follow up", due, waiting } : { what: "Follow up", due };

export const created: Created = {
  type: "created",
  askingPrice: 200_000,
  nextStep: { what: "First call", due: "2026-03-02" },
};
export const reached = (due: Day, waiting?: boolean): Action => ({
  type: "touched", channel: "call", outcome: "reached", nextStep: step(due, waiting),
});
export const noAnswer = (due: Day, waiting?: boolean): Action => ({
  type: "touched", channel: "call", outcome: "no_answer", nextStep: step(due, waiting),
});
export const theyContactedUs = (due: Day): Action => ({
  type: "touched", channel: "text", outcome: "they_contacted_us", nextStep: step(due),
});
export const plan = (due: Day, waiting?: boolean): Action => ({
  type: "next_step_set", nextStep: step(due, waiting),
});
export const toContract = (closingOn: Day): Action => ({
  type: "moved", to: "under_contract", offerPrice: 150_000, agreedPrice: 160_000, closingOn,
});
