import { describe, expect, it } from "vitest";
import { TABLE, depthOf, limitEdge, placeDeals, tableEdge, type MatDeal } from "@/desk/placement";

const deal = (id: string, days: number, limit = 2, stage: MatDeal["stage"] = "lead"): MatDeal => ({ id, days, limit, stage });
const find = (id: string, deals: MatDeal[]) => placeDeals(deals).find((entry) => entry.id === id)!;

describe("where a deal sits on the mat", () => {
  it("is at the top when we just spoke, on the edge at the limit, and off it one day later", () => {
    expect(find("a", [deal("a", 0)]).z).toBe(TABLE.zeroAt);
    expect(find("a", [deal("a", 2)]).z).toBe(limitEdge);
    expect(find("a", [deal("a", 3)]).z).toBeGreaterThan(limitEdge);
  });

  it("stops at the end of the table, however long the silence", () => {
    expect(find("a", [deal("a", 40)]).z).toBe(tableEdge);
  });

  it("never changes depth to avoid a neighbour", () => {
    const crowd = Array.from({ length: 11 }, (_, index) => deal(`d${index}`, 1));
    for (const entry of placeDeals(crowd)) expect(entry.z).toBe(depthOf(0.5));
  });

  it("never puts two deals in the same space, and keeps each in its own lane", () => {
    const crowd = Array.from({ length: 40 }, (_, index) =>
      deal(`d${index}`, index % 6, 2 + (index % 3), index % 2 ? "lead" : "offer_out"),
    );
    const placed = placeDeals(crowd);
    for (const [index, a] of placed.entries()) {
      for (const b of placed.slice(index + 1)) {
        const clash =
          a.level === b.level &&
          Math.abs(a.x - b.x) < TABLE.blockWidth &&
          Math.abs(a.z - b.z) < TABLE.blockDepth;
        expect(clash).toBe(false);
      }
    }
    const reach = placed.map((entry) => Math.abs(entry.x - (crowd.find((d) => d.id === entry.id)!.stage === "lead" ? -4 : 0)));
    expect(Math.max(...reach) + TABLE.blockWidth / 2).toBeLessThanOrEqual(TABLE.laneWidth / 2);
  });
});
