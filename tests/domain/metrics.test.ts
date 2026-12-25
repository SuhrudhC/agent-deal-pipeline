import { describe, expect, it } from "vitest";
import type { DealAction, DealEvent } from "../../src/domain/events";
import { ignoredReasons, stageVisits, summariseStages, weekChanges } from "../../src/domain/metrics";

const step = (due: string) => ({ what: "Call", due });
const tell = (...lines: [string, DealAction][]): DealEvent[] => [
  { type: "created", seq: 1, on: "2026-03-02", actor: "agent", askingPrice: 200_000, nextStep: step("2026-03-02") },
  ...lines.map(([on, action], index) => ({ ...action, seq: index + 2, on, actor: "agent" as const })),
];
const to = (stage: "evaluating" | "offer_out" | "lead", due: string): DealAction => ({
  type: "moved", to: stage, reason: "Because", offerPrice: 150_000, nextStep: step(due),
});
const lost: DealAction = { type: "moved", to: "fell_apart", fellApartReason: "price_gap" };
const stage = (histories: DealEvent[][], name: string, today = "2026-03-20") =>
  summariseStages(histories, today).find((entry) => entry.stage === name)!;

describe("conversion and time in stage", () => {
  it("leaves out skipped stages", () => {
    const jumped = tell(["2026-03-05", to("offer_out", "2026-03-06")]);
    expect(stageVisits(jumped).map((visit) => visit.stage)).toEqual(["lead", "offer_out"]);
    expect(stage([jumped], "evaluating").conversion).toEqual({ rate: null, advanced: 0, decided: 0 });
  });

  it("does not count a deal still in the stage, or one that moved back", () => {
    const sitting = tell(["2026-03-05", to("evaluating", "2026-03-06")]);
    const wentBack = tell(["2026-03-05", to("evaluating", "2026-03-06")], ["2026-03-07", to("lead", "2026-03-08")]);
    expect(stage([sitting, wentBack], "evaluating").conversion.decided).toBe(0);
  });

  it("is advanced over advanced plus fell apart", () => {
    const won = tell(["2026-03-05", to("evaluating", "2026-03-06")], ["2026-03-09", to("offer_out", "2026-03-10")]);
    const gone = tell(["2026-03-05", to("evaluating", "2026-03-06")], ["2026-03-15", lost]);
    const result = stage([won, gone], "evaluating");
    expect(result.conversion).toEqual({ rate: 0.5, advanced: 1, decided: 2 });
    expect(result.averageDays).toEqual({ days: 7, stays: 2 });
  });

  it("forgets a move that was undone", () => {
    const undone = tell(["2026-03-05", to("evaluating", "2026-03-06")], ["2026-03-05", { type: "undone", target: 2 }]);
    expect(stageVisits(undone)).toEqual([{ stage: "lead", from: "2026-03-02", to: null, exit: null }]);
  });
});

describe("what Priya hears about", () => {
  const flagged = tell();
  it("names a deal flagged for three days with no action", () => {
    expect(ignoredReasons(flagged, "2026-03-04")).toEqual([]);
    expect(ignoredReasons(flagged, "2026-03-05").map((reason) => reason.kind)).toContain("new_not_called");
  });

  it("stops naming it once the agent acts", () => {
    const acted = tell(["2026-03-05", { type: "noted", text: "On it" }]);
    expect(ignoredReasons(acted, "2026-03-06")).toEqual([]);
  });

  it("counts seven days including today", () => {
    expect(weekChanges([flagged], "2026-03-08").newLeads).toBe(1);
    expect(weekChanges([flagged], "2026-03-09").newLeads).toBe(0);
  });
});
