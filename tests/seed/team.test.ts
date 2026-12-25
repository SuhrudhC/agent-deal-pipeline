import { describe, expect, it } from "vitest";
import { actionProblems } from "@/domain/actions";
import { addDays } from "@/domain/calendar";
import { ignoredReasons, summariseStages, weekChanges } from "@/domain/metrics";
import { seedDeals } from "@/seed/deals";

const week = Array.from({ length: 7 }, (_, index) => addDays("2026-12-28", index));

describe.each(week)("the whole team's seed for a visitor arriving %s", (today) => {
  const all = seedDeals(today);

  it("contains nothing the app itself would have refused", () => {
    const refused = all.flatMap(({ id, events }) =>
      events.slice(1).flatMap((event, index) => {
        const { seq, on, actor, ...action } = event;
        if (action.type === "created") return [`${id} created twice`];
        const earlier = events.slice(0, index + 1);
        return Object.values(actionProblems(earlier, action, actor, on)).map(
          (why) => `${id} #${seq}: ${why}`,
        );
      }),
    );
    expect(refused).toEqual([]);
  });

  it("shows Priya that Offer out is where deals jam and die", () => {
    const stages = summariseStages(all.map((deal) => deal.events), today);
    const most = (pick: (stage: (typeof stages)[number]) => number) =>
      stages.toSorted((a, b) => pick(b) - pick(a))[0]?.stage;
    expect(most((stage) => stage.stuck)).toBe("offer_out");
    expect(most((stage) => -(stage.conversion.rate ?? 1))).toBe("offer_out");
  });

  it("gives Priya a few deals nobody has acted on, and a week with news in it", () => {
    const ignored = all.filter((deal) => ignoredReasons(deal.events, today).length > 0);
    expect(ignored.length).toBeGreaterThanOrEqual(2);
    expect(ignored.length).toBeLessThanOrEqual(6);
    const changes = weekChanges(all.map((deal) => deal.events), today);
    expect(Math.min(...Object.values(changes))).toBeGreaterThan(0);
  });
});
