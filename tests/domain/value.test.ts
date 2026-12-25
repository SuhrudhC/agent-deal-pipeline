import { describe, expect, it } from "vitest";
import { replay } from "../../src/domain/events";
import { LIVE_STAGES } from "../../src/domain/stages";
import { dealValue } from "../../src/domain/value";
import { contract, created, deal, history, toContract } from "./build";

describe("what a deal is worth", () => {
  it("is the asking price before we make an offer", () => {
    expect(dealValue(deal())).toEqual({ amount: 200_000, basis: "asking" });
  });

  it("is our latest offer once there is one", () => {
    const d = replay(history(
      ["2026-03-02", created], ["2026-03-03", { type: "moved", to: "negotiating", offerPrice: 150_000 }],
      ["2026-03-04", { type: "offer_revised", offerPrice: 155_000 }],
    ));
    expect(dealValue(d)).toEqual({ amount: 155_000, basis: "offered" });
  });

  it.each(["under_contract", "closed"] as const)("is the agreed price when %s", (stage) => {
    expect(dealValue(contract({ stage }))).toEqual({ amount: 160_000, basis: "signed" });
  });

  it.each(LIVE_STAGES.filter((s) => s !== "under_contract"))("ignores an old agreed price in %s", (stage) => {
    expect(dealValue(contract({ stage }))).toEqual({ amount: 150_000, basis: "offered" });
  });

  it("goes back to our offer when a deal falls back from under contract", () => {
    const d = replay(history(
      ["2026-03-02", created], ["2026-03-03", toContract("2026-04-10")],
      ["2026-03-05", { type: "moved", to: "negotiating", reason: "Inspection found foundation damage" }],
    ));
    expect(dealValue(d)).toEqual({ amount: 150_000, basis: "offered" });
  });
});
