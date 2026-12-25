import { addDays, type Day } from "@/domain/calendar";
import type { ContractItemKind, NextStep } from "@/domain/deal";
import type { Channel, DealAction, DealEvent, TouchOutcome } from "@/domain/events";
import type { MoveRequest } from "@/domain/transitions";

/**
 * Seed deals are written as short histories. Days are relative to the day the visitor arrives:
 * -3 is three days ago, 2 is the day after tomorrow.
 */
type Line = (today: Day) => { on: Day; actor: "agent" | "manager"; action: DealAction };
type Plan = (today: Day) => NextStep;
type RelativeMove = Omit<MoveRequest, "to" | "nextStep" | "closingOn" | "checkBackOn"> & {
  next?: Plan;
  closing?: number;
  checkBack?: number;
};

export const next = (due: number, what: string): Plan => (today) => ({
  what,
  due: addDays(today, due),
});

export const waitUntil = (due: number, what: string): Plan => (today) => ({
  what,
  due: addDays(today, due),
  waiting: true,
});

const line =
  (on: number, build: (today: Day) => DealAction, actor: "agent" | "manager" = "agent"): Line =>
  (today) => ({ on: addDays(today, on), actor, action: build(today) });

const touch =
  (outcome: TouchOutcome) => (on: number, channel: Channel, plan: Plan, note?: string) =>
    line(on, (today) => ({
      type: "touched",
      channel,
      outcome,
      nextStep: plan(today),
      ...(note ? { note } : {}),
    }));

export const reached = touch("reached");
export const noAnswer = touch("no_answer");
export const theyCalled = touch("they_contacted_us");

export const push = (on: number, plan: Plan) =>
  line(on, (today) => ({ type: "next_step_set", nextStep: plan(today) }));

export const note = (on: number, text: string) => line(on, () => ({ type: "noted", text }));

export const priyaAsks = (on: number, text: string) =>
  line(on, () => ({ type: "question_asked", text }), "manager");

export const item = (on: number, kind: ContractItemKind, due: number, done: boolean) =>
  line(on, (today) => ({ type: "contract_item_set", kind, due: addDays(today, due), done }));

export const move = (on: number, to: MoveRequest["to"], details: RelativeMove = {}) =>
  line(on, (today) => {
    const { next: plan, closing, checkBack, ...rest } = details;
    return {
      type: "moved",
      to,
      ...rest,
      ...(plan ? { nextStep: plan(today) } : {}),
      ...(closing === undefined ? {} : { closingOn: addDays(today, closing) }),
      ...(checkBack === undefined ? {} : { checkBackOn: addDays(today, checkBack) }),
    };
  });

/** Turns a story into the events the app would have recorded had it all happened live. */
export function tell(started: number, askingPrice: number, lines: Line[], today: Day): DealEvent[] {
  const created: DealEvent = {
    type: "created",
    seq: 1,
    on: addDays(today, started),
    actor: "agent",
    askingPrice,
    nextStep: { what: "First call", due: addDays(today, started) },
  };
  const rest = lines.map((make, index): DealEvent => {
    const { on, actor, action } = make(today);
    return { ...action, seq: index + 2, on, actor };
  });
  return [created, ...rest];
}

export type { Line };
