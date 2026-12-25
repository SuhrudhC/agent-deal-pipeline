import { describe, expect, it } from "vitest";
import { attentionFor, isPastLimit, silenceOn } from "@/domain/attention";
import { addWorkingDays } from "@/domain/calendar";
import { replay } from "@/domain/events";
import { isLive } from "@/domain/stages";
import { silenceUsed } from "@/scene/placement";
import { seedDeals } from "@/seed/deals";
import { viewDeal } from "@/view/deal";

const TODAY = "2026-12-28";
const rows = seedDeals(TODAY).map((deal) => ({ ...deal, workspaceId: "w", facts: replay(deal.events), version: deal.events.length }));
const live = rows.filter((row) => isLive(row.facts.stage)).map((row) => ({ row, view: viewDeal(row, "agent", TODAY) }));

describe("the picture and the list agree about silence", () => {
  it("a house is past the line exactly when the list calls the deal quiet, today and on each day ahead", () => {
    for (const { row, view } of live) {
      [view.silence!, ...view.outlook].forEach((silence, ahead) => {
        const day = addWorkingDays(TODAY, ahead);
        const quiet = attentionFor(row.facts, day).some((reason) => reason.kind === "quiet");
        expect([view.address, ahead, isPastLimit(silence)]).toEqual([view.address, ahead, quiet]);
        expect(silenceUsed(silence) > 1).toBe(quiet);
      });
    }
  });

  it("looking ahead finds more quiet deals than today, never fewer in total", () => {
    const past = (ahead: number) => live.filter(({ view }) => isPastLimit([view.silence!, ...view.outlook][ahead]!)).length;
    expect(past(0)).toBeGreaterThan(0);
    expect(past(4)).toBeGreaterThan(past(0));
  });

  it("rests a deal at the top while its seller has asked for time", () => {
    const { row } = live.find(({ row }) => row.facts.stage === "evaluating")!;
    const nextStep = { what: "Call back", due: "2027-01-08", waiting: true };
    const silence = silenceOn({ ...row.facts, nextStep }, "evaluating", TODAY);
    expect(silence.limit).toBeNull();
    expect(silenceUsed(silence)).toBe(0);
    expect(isPastLimit(silence)).toBe(false);
  });
});
