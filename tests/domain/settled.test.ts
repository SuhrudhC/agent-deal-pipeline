import { describe, expect, it } from "vitest";
import { replay, type DealAction, type DealEvent } from "../../src/domain/events";

const step = (due: string) => ({ what: "Call", due });
const tell = (...lines: [string, DealAction][]): DealEvent[] => [
  { type: "created", seq: 1, on: "2026-03-02", actor: "agent", askingPrice: 200_000, nextStep: step("2026-03-02") },
  ...lines.map(([on, action], index) => ({ ...action, seq: index + 2, on, actor: "agent" as const })),
];
const signed: [string, DealAction] = [
  "2026-03-03",
  { type: "moved", to: "under_contract", offerPrice: 180_000, agreedPrice: 185_000, closingOn: "2026-03-20", nextStep: step("2026-03-18") },
];
const dueDates = (events: DealEvent[]) =>
  Object.fromEntries(replay(events).contractItems.map((item) => [item.kind, item.due]));

describe("when the closing date changes", () => {
  it("moves the dates counted back from closing and leaves the ones the contract fixes", () => {
    const before = dueDates(tell(signed));
    const after = dueDates(
      tell(signed, ["2026-03-04", { type: "closing_changed", closingOn: "2026-03-25", reason: "Title" }]),
    );
    expect(before).toEqual({ earnest_money: "2026-03-06", inspection_end: "2026-03-10", title_clear: "2026-03-15", buyer_confirmed: "2026-03-15" });
    expect(after).toEqual({ ...before, title_clear: "2026-03-20", buyer_confirmed: "2026-03-20" });
  });

  it("does not touch a date that is already done", () => {
    const after = dueDates(
      tell(
        signed,
        ["2026-03-04", { type: "contract_item_set", kind: "title_clear", due: "2026-03-04", done: true }],
        ["2026-03-04", { type: "closing_changed", closingOn: "2026-03-25", reason: "Buyer" }],
      ),
    );
    expect(after.title_clear).toBe("2026-03-04");
  });
});

describe("when a deal is reopened", () => {
  it("forgets misses, pushes and waits from before", () => {
    const miss = (on: string, due: string): [string, DealAction] => [
      on,
      { type: "touched", channel: "call", outcome: "no_answer", nextStep: step(due) },
    ];
    const deal = replay(
      tell(
        miss("2026-03-03", "2026-03-04"),
        miss("2026-03-04", "2026-03-05"),
        ["2026-03-05", { type: "next_step_set", nextStep: { ...step("2026-03-09"), waiting: true } }],
        ["2026-03-10", { type: "moved", to: "fell_apart", fellApartReason: "stopped_answering" }],
        ["2026-03-20", { type: "moved", to: "lead", nextStep: step("2026-03-21") }],
      ),
    );
    expect(deal).toMatchObject({ missedInARow: 0, pushesSinceContact: 0, waitedSinceContact: false, reopenedOn: "2026-03-20" });
  });
});
