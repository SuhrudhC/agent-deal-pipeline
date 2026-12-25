import { describe, expect, it } from "vitest";
import { MAX_USED, STRIP, placeDeals, slideOf, type SceneDeal } from "@/scene/placement";

const deal = (id: string, days: number, limit = 2, stage: SceneDeal["stage"] = "lead"): SceneDeal => ({ id, days, limit, stage });
const find = (id: string, deals: SceneDeal[]) => placeDeals(deals).find((entry) => entry.id === id)!;

describe("where a deal sits on its strip", () => {
  it("is at the top when we just spoke, on the yellow line at the limit, and past it one day later", () => {
    expect(find("a", [deal("a", 0)]).s).toBe(STRIP.zeroAt);
    expect(find("a", [deal("a", 2)]).s).toBe(slideOf(1));
    expect(find("a", [deal("a", 3)]).s).toBeGreaterThan(slideOf(1));
  });

  it("stops at the end of the strip, however long the silence", () => {
    expect(find("a", [deal("a", 40)]).s).toBe(slideOf(MAX_USED));
  });

  it("never moves along the strip to avoid a neighbour", () => {
    const crowd = Array.from({ length: 11 }, (_, index) => deal(`d${index}`, 1));
    for (const entry of placeDeals(crowd)) expect(entry.s).toBe(slideOf(0.5));
  });

  it("never puts two deals in the same space, and keeps each on its own strip", () => {
    const crowd = Array.from({ length: 40 }, (_, index) =>
      deal(`d${index}`, index % 6, 2 + (index % 3), index % 2 ? "lead" : "offer_out"),
    );
    const placed = placeDeals(crowd);
    for (const [index, a] of placed.entries()) {
      for (const b of placed.slice(index + 1)) {
        const clash =
          a.level === b.level &&
          Math.abs(a.x - b.x) < STRIP.houseWidth &&
          Math.abs(a.s - b.s) < STRIP.houseDepth;
        expect(clash).toBe(false);
      }
    }
    const reach = placed.map((entry) => Math.abs(entry.x - (crowd.find((d) => d.id === entry.id)!.stage === "lead" ? -4 : 0)));
    expect(Math.max(...reach) + STRIP.houseWidth / 2).toBeLessThanOrEqual(STRIP.width / 2);
  });
});
