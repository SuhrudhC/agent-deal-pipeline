import { describe, expect, it } from "vitest";
import { actionProblems } from "../../src/domain/actions";
import { replay } from "../../src/domain/events";
import { LIVE_STAGES, type LiveStage } from "../../src/domain/stages";
import { moveProblems } from "../../src/domain/transitions";
import { contract, created, deal, history, kinds, reached, step, toContract } from "./build";

const today = "2026-03-04";
const pairs = LIVE_STAGES.flatMap((from) => LIVE_STAGES.map((to) => [from, to] as [LiveStage, LiveStage]));
const forward = pairs.filter(([a, b]) => LIVE_STAGES.indexOf(a) < LIVE_STAGES.indexOf(b));
const backward = pairs.filter(([a, b]) => LIVE_STAGES.indexOf(a) > LIVE_STAGES.indexOf(b));

const needs: Record<LiveStage, string[]> = {
  lead: [],
  evaluating: [],
  offer_out: ["offerPrice"],
  negotiating: ["offerPrice"],
  under_contract: ["agreedPrice", "closingOn", "offerPrice"],
};
const full = { offerPrice: 150_000, agreedPrice: 160_000, closingOn: "2026-04-10" };

describe("moving forward", () => {
  it.each(forward)("%s to %s is allowed when everything needed is given with the move", (from, to) => {
    const given = Object.fromEntries(needs[to].map((k) => [k, full[k as keyof typeof full]]));
    expect(moveProblems(deal({ stage: from }), { to, ...given }, today)).toEqual({});
  });

  it.each(forward)("%s to %s is allowed when everything needed is already on the deal", (from, to) => {
    expect(moveProblems(deal({ stage: from, ...full }), { to }, today)).toEqual({});
  });

  it.each(forward)("%s to %s names every missing thing, including for skipped stages", (from, to) => {
    expect(Object.keys(moveProblems(deal({ stage: from }), { to }, today)).sort()).toEqual(needs[to]);
  });

  it.each(LIVE_STAGES)("moving a %s deal to the stage it is already in is not a move", (stage) => {
    expect(moveProblems(deal({ stage, ...full }), { to: stage, reason: "x" }, today)).toHaveProperty("to");
  });
});

describe("moving backward", () => {
  it.each(backward)("%s to %s needs a reason", (from, to) => {
    const d = deal({ stage: from, ...full });
    expect(moveProblems(d, { to }, today)).toHaveProperty("reason");
    expect(moveProblems(d, { to, reason: "" }, today)).toHaveProperty("reason");
    expect(moveProblems(d, { to, reason: "Seller wants to rethink" }, today)).toEqual({});
  });
});

describe("closing", () => {
  it("needs confirmation that it funded", () => {
    expect(moveProblems(contract(), { to: "closed" }, today)).toHaveProperty("funded");
    expect(moveProblems(contract(), { to: "closed", funded: false }, today)).toHaveProperty("funded");
    expect(moveProblems(contract(), { to: "closed", funded: true }, today)).toEqual({});
  });

  it.each(LIVE_STAGES.filter((s) => s !== "under_contract"))("is not possible from %s", (stage) => {
    expect(moveProblems(deal({ stage, ...full }), { to: "closed", funded: true }, today)).toHaveProperty("to");
  });
});

describe("falling apart", () => {
  it.each(LIVE_STAGES)("from %s needs a reason from the list and nothing else", (stage) => {
    const d = deal({ stage, ...full });
    expect(moveProblems(d, { to: "fell_apart" }, today)).toHaveProperty("fellApartReason");
    expect(moveProblems(d, { to: "fell_apart", fellApartReason: "price_gap" }, today)).toEqual({});
    expect(moveProblems(d, { to: "fell_apart", fellApartReason: "price_gap", checkBackOn: "2026-06-01" }, today)).toEqual({});
  });

  it("cannot happen to a deal that is already closed", () => {
    expect(moveProblems(contract({ stage: "closed" }), { to: "fell_apart", fellApartReason: "other" }, today)).toHaveProperty("to");
  });
});

describe("reopening", () => {
  const lost = (from: LiveStage, reason: "price_gap" | "do_not_contact" = "price_gap") =>
    deal({ ...full, closingOn: "2026-03-01", stage: "fell_apart", nextStep: null, fellApart: { reason, from, checkBackOn: null } });
  const extra = (to: LiveStage) => (to === "under_contract" ? { closingOn: "2026-04-10" } : {});

  it.each(LIVE_STAGES)("returns a deal lost from %s to that stage, with a next step", (stage) => {
    expect(moveProblems(lost(stage), { to: stage, nextStep: step("2026-03-05"), ...extra(stage) }, today)).toEqual({});
    expect(moveProblems(lost(stage), { to: stage, ...extra(stage) }, today)).toHaveProperty("nextStep");
  });

  it.each(pairs.filter(([a, b]) => a !== b))("does not put a deal lost from %s into %s", (from, to) => {
    expect(moveProblems(lost(from), { to, reason: "x", nextStep: step("2026-03-05"), ...extra(to) }, today)).toHaveProperty("to");
  });

  it("does not take a lost deal straight to closed", () => {
    expect(moveProblems(lost("under_contract"), { to: "closed", funded: true }, today)).toHaveProperty("to");
  });

  it("into under contract needs a new closing date even though the old one is on file", () => {
    expect(moveProblems(lost("under_contract"), { to: "under_contract", nextStep: step("2026-03-05") }, today)).toHaveProperty("closingOn");
  });

  it("a seller who asked not to be contacted reopens only if they contacted us", () => {
    const move = { to: "lead", nextStep: step("2026-03-05") } as const;
    expect(moveProblems(lost("lead", "do_not_contact"), move, today)).not.toEqual({});
    expect(moveProblems(lost("lead", "do_not_contact"), { ...move, theyContactedUs: false }, today)).not.toEqual({});
    expect(moveProblems(lost("lead", "do_not_contact"), { ...move, theyContactedUs: true }, today)).toEqual({});
  });

  it("restarts both the quiet clock and the stage clock", () => {
    const d = replay(history(
      ["2026-02-02", created], ["2026-02-02", reached("2026-02-04")],
      ["2026-02-05", { type: "moved", to: "fell_apart", fellApartReason: "price_gap" }],
      ["2026-03-02", { type: "moved", to: "lead", nextStep: step("2026-03-02") }],
    ));
    expect(d).toMatchObject({ stage: "lead", stageSince: "2026-03-02", reopenedOn: "2026-03-02", fellApart: null });
    expect(kinds(d, "2026-03-04")).not.toContain("quiet");
    expect(kinds(d, "2026-03-05")).toContain("quiet");
    expect(kinds(d, "2026-03-16")).not.toContain("stuck");
    expect(kinds(d, "2026-03-17")).toContain("stuck");
  });
});

describe("what a move records", () => {
  it("stores the stage, the figures and the closing date, and restarts the stage clock", () => {
    const d = replay(history(["2026-03-02", created], ["2026-03-04", toContract("2026-04-10")]));
    expect(d).toMatchObject({ stage: "under_contract", stageSince: "2026-03-04", ...full });
  });

  it("remembers which stage a lost deal left, why, and when to check back", () => {
    const d = replay(history(["2026-03-02", created], ["2026-03-03", { type: "moved", to: "evaluating" }],
      ["2026-03-04", { type: "moved", to: "fell_apart", fellApartReason: "title", checkBackOn: "2026-05-01" }]));
    expect(d.stage).toBe("fell_apart");
    expect(d.fellApart).toEqual({ reason: "title", from: "evaluating", checkBackOn: "2026-05-01" });
  });

  it("an offer revised while negotiating changes the offer but not the stage or its clock", () => {
    const events = history(["2026-03-02", created], ["2026-03-03", { type: "moved", to: "negotiating", offerPrice: 150_000 }]);
    expect(actionProblems(events, { type: "offer_revised", offerPrice: 155_000 }, "agent", "2026-03-05")).toEqual({});
    const d = replay([...events, { type: "offer_revised", offerPrice: 155_000, seq: 3, on: "2026-03-05", actor: "agent" }]);
    expect(d).toMatchObject({ stage: "negotiating", stageSince: "2026-03-03", offerPrice: 155_000 });
  });
});

describe("when the closing date has passed", () => {
  const passed = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-10")], ["2026-03-02", toContract("2026-03-10")]);
  const day = "2026-03-11";

  it("the agent can close it, change the date with a reason, or end it", () => {
    expect(kinds(replay(passed), day)[0]).toBe("contract_late");
    expect(actionProblems(passed, { type: "moved", to: "closed", funded: true }, "agent", day)).toEqual({});
    expect(actionProblems(passed, { type: "closing_changed", closingOn: "2026-03-25", reason: "Title delay" }, "agent", day)).toEqual({});
    expect(actionProblems(passed, { type: "moved", to: "fell_apart", fellApartReason: "title" }, "agent", day)).toEqual({});
  });

  it("the date cannot be changed without a reason", () => {
    expect(actionProblems(passed, { type: "closing_changed", closingOn: "2026-03-25", reason: "" }, "agent", day)).toHaveProperty("reason");
  });

  it("a new closing date clears the flag when every contract item is done", () => {
    const done = (["earnest_money", "inspection_end", "title_clear", "buyer_confirmed"] as const).map(
      (kind) => ["2026-03-04", { type: "contract_item_set", kind, due: "2026-03-05", done: true }] as Parameters<typeof history>[0],
    );
    const before = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-10")], ["2026-03-02", toContract("2026-03-10")], ...done);
    expect(kinds(replay(before), day)).toContain("contract_late");
    const d = replay([...before, { type: "closing_changed", closingOn: "2026-03-25", reason: "Title delay", seq: 8, on: day, actor: "agent" }]);
    expect(d.closingOn).toBe("2026-03-25");
    expect(kinds(d, day)).not.toContain("contract_late");
  });
});

describe("contract terms", () => {
  const signed = [["2026-03-02", created], ["2026-03-02", toContract("2026-04-10")]] as const;
  const signedDeal = () => history(...signed.map((entry) => [...entry] as [string, typeof created]));

  it("are gone once the deal goes back to talking, so the next contract asks again", () => {
    const events = history(...signed.map((entry) => [...entry] as [string, typeof created]), [
      "2026-03-04", { type: "moved", to: "negotiating", reason: "Inspection found water damage" },
    ]);
    const facts = replay(events);
    expect(facts).toMatchObject({ agreedPrice: null, closingOn: null, contractItems: [], offerPrice: 150_000 });
    expect(Object.keys(moveProblems(facts, { to: "under_contract", nextStep: step("2026-03-06") }, today)).sort()).toEqual([
      "agreedPrice",
      "closingOn",
    ]);
  });

  it("cannot be slipped in by a move to another stage", () => {
    const events = history(["2026-03-02", created], [
      "2026-03-02", { type: "moved", to: "offer_out", offerPrice: 150_000, agreedPrice: 1, closingOn: "2026-04-10" },
    ]);
    expect(replay(events)).toMatchObject({ agreedPrice: null, closingOn: null });
  });

  it("stay on record when the deal falls apart", () => {
    const events = [...signedDeal(), {
      seq: 3, on: "2026-03-04", actor: "agent", type: "moved", to: "fell_apart", fellApartReason: "title",
    } as const];
    expect(replay(events).agreedPrice).toBe(160_000);
  });
});

describe("waiting on the seller", () => {
  it("is allowed again after a reopened deal, whatever happened before it fell apart", () => {
    const ended = deal({ stage: "fell_apart", waitedSinceContact: true, nextStep: null, fellApart: { reason: "price_gap", from: "lead", checkBackOn: null } });
    expect(moveProblems(ended, { to: "lead", nextStep: step("2026-03-06", true) }, today)).toEqual({});
  });
});
