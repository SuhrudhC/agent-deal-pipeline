import { describe, expect, it } from "vitest";
import { replay } from "@/domain/events";
import { seedDeals } from "@/seed/deals";
import { viewDeal } from "@/view/deal";
import { whatHappened } from "@/view/history";
import { morning } from "@/view/morning";

const TODAY = "2026-12-28";
const rows = seedDeals(TODAY)
  .filter((deal) => deal.agent === "daniel")
  .map((deal) => ({ ...deal, workspaceId: "w", facts: replay(deal.events), version: deal.events.length }));
const views = () => rows.map((row) => viewDeal(row, "agent", TODAY));

describe("Daniel's morning", () => {
  it("puts the late title and tomorrow's closing on top", () => {
    const { toDo } = morning(views(), TODAY);
    expect(toDo.slice(0, 2).map((deal) => deal.id)).toEqual(["P012", "P009"]);
    expect(toDo.length).toBeLessThanOrEqual(16);
  });

  it("moves a deal to handled once he has tried and planned", () => {
    const index = rows.findIndex((row) => row.id === "P017");
    const row = rows[index]!;
    const events = [...row.events, {
      type: "touched", channel: "call", outcome: "no_answer", seq: 99, on: TODAY, actor: "agent",
      nextStep: { what: "Try again", due: "2026-12-29" },
    } as const];
    const after = views();
    after[index] = viewDeal({ ...row, events, facts: replay(events) }, "agent", TODAY);
    const result = morning(after, TODAY);
    expect(result.toDo.map((deal) => deal.id)).not.toContain("P017");
    expect(result.handled.map((deal) => deal.id)).toEqual(["P017"]);
    expect(result.handled[0]!.reasons.map((reason) => reason.kind)).toContain("quiet");
  });

  it("can tell a deal's story without Daniel", () => {
    const row = rows.find((deal) => deal.id === "P001")!;
    expect(whatHappened(row.events, row.facts, TODAY)).toBe(
      "Came in Sat, Dec 19, in Offer out since Sat, Dec 26. Spoke 3 times in 3 tries, last yesterday. Last word: “Got it, reading it tonight.”",
    );
  });
});
