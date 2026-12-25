import { describe, expect, it } from "vitest";
import { actionProblems } from "../../src/domain/actions";
import { replay } from "../../src/domain/events";
import { moveProblems } from "../../src/domain/transitions";
import type { LiveStage } from "../../src/domain/stages";
import { contract, created, deal, history, kinds, noAnswer, plan, reached, step, theyContactedUs, toContract } from "./build";

const inStage = (stage: LiveStage, over = {}) =>
  stage === "under_contract" ? contract(over) : deal({ stage, offerPrice: 150_000, ...over });

// The next step is already past in these, so it buys no extra time.
const past = step("2026-03-02");

describe("quiet limit by stage", () => {
  it.each<[LiveStage, string, string]>([
    ["lead", "2026-03-04", "2026-03-05"],
    ["evaluating", "2026-03-05", "2026-03-06"],
    ["offer_out", "2026-03-04", "2026-03-05"],
    ["negotiating", "2026-03-04", "2026-03-05"],
    ["under_contract", "2026-03-07", "2026-03-09"],
  ])("a %s deal is fine at its limit and quiet one day past it", (stage, atLimit, onePast) => {
    const d = inStage(stage, { nextStep: past });
    expect(kinds(d, atLimit)).not.toContain("quiet");
    expect(kinds(d, onePast)).toContain("quiet");
  });

  // Last contact Friday March 6. Sunday March 8 must not count.
  it.each<[LiveStage, string, string]>([
    ["lead", "2026-03-09", "2026-03-10"],
    ["evaluating", "2026-03-10", "2026-03-11"],
    ["offer_out", "2026-03-09", "2026-03-10"],
    ["negotiating", "2026-03-09", "2026-03-10"],
    ["under_contract", "2026-03-12", "2026-03-13"],
  ])("Sunday does not use up a day of silence for a %s deal", (stage, atLimit, onePast) => {
    const d = inStage(stage, { lastContactOn: "2026-03-06", nextStep: past });
    expect(kinds(d, atLimit)).not.toContain("quiet");
    expect(kinds(d, onePast)).toContain("quiet");
  });

  it("a deal at its limit on Saturday is still at its limit on Sunday", () => {
    const d = deal({ lastContactOn: "2026-03-05", nextStep: past });
    expect(kinds(d, "2026-03-08")).not.toContain("quiet");
    expect(kinds(d, "2026-03-09")).toContain("quiet");
  });

  it("under contract gets the shorter limit when closing is seven days away, not eight", () => {
    expect(kinds(contract({ nextStep: past, closingOn: "2026-03-12" }), "2026-03-05")).toContain("quiet");
    expect(kinds(contract({ nextStep: past, closingOn: "2026-03-13" }), "2026-03-05")).not.toContain("quiet");
  });

  it("two days of silence in the final week is still within the limit", () => {
    expect(kinds(contract({ nextStep: past, closingOn: "2026-03-10" }), "2026-03-04")).not.toContain("quiet");
  });
});

describe("where the quiet count starts", () => {
  it("counts from creation when nobody has reached the seller", () => {
    const d = deal({ lastContactOn: null, lastTouchOn: "2026-03-03", missedInARow: 1, nextStep: past });
    expect(kinds(d, "2026-03-04")).not.toContain("quiet");
    expect(kinds(d, "2026-03-05")).toContain("quiet");
  });

  it("counts from reopening when that is later than the last contact", () => {
    const d = deal({ createdOn: "2026-02-02", lastContactOn: "2026-02-03", reopenedOn: "2026-03-02", nextStep: past });
    expect(kinds(d, "2026-03-04")).not.toContain("quiet");
    expect(kinds(d, "2026-03-05")).toContain("quiet");
  });

  it("counts from the last contact when that is later than reopening", () => {
    const d = deal({ createdOn: "2026-02-02", reopenedOn: "2026-02-16", nextStep: past });
    expect(kinds(d, "2026-03-04")).not.toContain("quiet");
    expect(kinds(d, "2026-03-05")).toContain("quiet");
  });
});

describe("only reaching the seller resets quiet", () => {
  it("an unanswered call does not reset it", () => {
    const d = replay(history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04")], ["2026-03-04", noAnswer("2026-03-04")]));
    expect(d.lastContactOn).toBe("2026-03-02");
    expect(kinds(d, "2026-03-05")).toContain("quiet");
  });

  it("moving stage does not reset it", () => {
    const d = replay(history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04")], ["2026-03-05", { type: "moved", to: "evaluating" }]));
    expect(d.lastContactOn).toBe("2026-03-02");
    expect(kinds(d, "2026-03-06")).toContain("quiet");
  });

  it("pushing the next step does not reset it, even when pushed again and again", () => {
    const d = replay(history(
      ["2026-03-02", created], ["2026-03-02", reached("2026-03-03")],
      ["2026-03-03", plan("2026-03-05")], ["2026-03-05", plan("2026-03-20")],
    ));
    expect(d.lastContactOn).toBe("2026-03-02");
    expect(kinds(d, "2026-03-07")).toContain("quiet");
  });

  it("notes, revised offers and keeping a deal do not reset it", () => {
    const d = replay(history(
      ["2026-03-02", created], ["2026-03-02", reached("2026-03-04")],
      ["2026-03-02", { type: "moved", to: "negotiating", offerPrice: 150_000 }],
      ["2026-03-05", { type: "noted", text: "Drove past" }],
      ["2026-03-05", { type: "offer_revised", offerPrice: 155_000 }],
      ["2026-03-05", { type: "kept", until: "2026-03-10", reason: "Probate hearing" }],
    ));
    expect(kinds(d, "2026-03-05")).toContain("quiet");
  });

  it("a question from the manager does not reset it", () => {
    const d = replay(history(
      ["2026-03-02", created], ["2026-03-02", reached("2026-03-04")],
      ["2026-03-05", { type: "question_asked", text: "What is the hold up?" }, "manager"],
    ));
    expect(kinds(d, "2026-03-05")).toEqual(expect.arrayContaining(["question", "quiet"]));
  });

  it.each([["reaching the seller", reached("2026-03-06")], ["the seller contacting us", theyContactedUs("2026-03-06")]])(
    "%s does reset it", (_name, touch) => {
      const d = replay(history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04")], ["2026-03-06", touch]));
      expect(d.lastContactOn).toBe("2026-03-06");
      expect(kinds(d, "2026-03-09")).not.toContain("quiet");
      expect(kinds(d, "2026-03-10")).toContain("quiet");
    });
});

describe("a next step still ahead", () => {
  it.each<[LiveStage, string, string]>([
    ["lead", "2026-03-06", "2026-03-07"],
    ["evaluating", "2026-03-09", "2026-03-10"],
    ["offer_out", "2026-03-06", "2026-03-07"],
    ["negotiating", "2026-03-06", "2026-03-07"],
    ["under_contract", "2026-03-13", "2026-03-14"],
  ])("buys a %s deal exactly twice the limit and no more", (stage, atDouble, onePast) => {
    const d = inStage(stage);
    expect(kinds(d, atDouble)).not.toContain("quiet");
    expect(kinds(d, onePast)).toContain("quiet");
  });

  it("buys twice the shorter limit in the final week", () => {
    const d = contract({ closingOn: "2026-03-10", nextStep: step("2026-03-09") });
    expect(kinds(d, "2026-03-06")).not.toContain("quiet");
    expect(kinds(d, "2026-03-07")).toContain("quiet");
  });
});

describe("waiting on the seller", () => {
  it("pauses quiet while the wait is still running", () => {
    const d = deal({ nextStep: step("2026-03-09", true), waitedSinceContact: true });
    expect(kinds(d, "2026-03-07")).not.toContain("quiet");
  });

  it("counts the full silence once the wait is over, not just the days since", () => {
    const d = deal({ stage: "evaluating", nextStep: step("2026-03-06", true), waitedSinceContact: true });
    expect(kinds(d, "2026-03-05")).not.toContain("quiet");
    expect(kinds(d, "2026-03-07")).toContain("quiet");
  });

  it("counts the paused days when an ordinary next step replaces the wait", () => {
    const d = replay(history(
      ["2026-03-02", created], ["2026-03-02", reached("2026-03-06", true)], ["2026-03-07", plan("2026-03-20")],
    ));
    expect(kinds(d, "2026-03-07")).toContain("quiet");
  });

  const spoken = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04")]);

  it("may run seven calendar days but not eight", () => {
    expect(actionProblems(spoken, plan("2026-03-10", true), "agent", "2026-03-03")).toEqual({});
    expect(actionProblems(spoken, plan("2026-03-11", true), "agent", "2026-03-03")).toHaveProperty("nextStep");
  });

  it("is held to seven days when set by logging a touch or moving stage", () => {
    expect(actionProblems(spoken, reached("2026-03-10", true), "agent", "2026-03-03")).toEqual({});
    expect(actionProblems(spoken, reached("2026-03-11", true), "agent", "2026-03-03")).toHaveProperty("nextStep");
    expect(moveProblems(deal(), { to: "evaluating", nextStep: step("2026-03-11", true) }, "2026-03-03")).toHaveProperty("nextStep");
  });

  it("is allowed only once per contact", () => {
    const waited = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04")], ["2026-03-03", plan("2026-03-05", true)]);
    expect(actionProblems(waited, plan("2026-03-09", true), "agent", "2026-03-06")).toHaveProperty("nextStep");
    expect(actionProblems(waited, plan("2026-03-09"), "agent", "2026-03-06")).toEqual({});
  });

  it("counts a wait set in the same action as the contact", () => {
    const waited = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04", true)]);
    expect(actionProblems(waited, plan("2026-03-09", true), "agent", "2026-03-05")).toHaveProperty("nextStep");
  });

  it("cannot be renewed by an unanswered call or a stage move", () => {
    const waited = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04", true)], ["2026-03-05", noAnswer("2026-03-06")]);
    expect(actionProblems(waited, noAnswer("2026-03-09", true), "agent", "2026-03-06")).toHaveProperty("nextStep");
    expect(actionProblems(waited, { type: "moved", to: "evaluating", nextStep: step("2026-03-09", true) }, "agent", "2026-03-06")).toHaveProperty("nextStep");
  });

  it("is allowed again after a new contact", () => {
    const again = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04", true)], ["2026-03-05", theyContactedUs("2026-03-06")]);
    expect(actionProblems(again, plan("2026-03-12", true), "agent", "2026-03-06")).toEqual({});
    const before = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04", true)]);
    expect(actionProblems(before, reached("2026-03-12", true), "agent", "2026-03-06")).toEqual({});
  });
});

describe("next steps and the closing date", () => {
  const signed = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04")], ["2026-03-02", toContract("2026-03-20")]);

  it("no next step can be dated after a closing that is still ahead", () => {
    expect(actionProblems(signed, plan("2026-03-20"), "agent", "2026-03-04")).toEqual({});
    expect(actionProblems(signed, plan("2026-03-21"), "agent", "2026-03-04")).toHaveProperty("nextStep");
    expect(actionProblems(signed, reached("2026-03-21"), "agent", "2026-03-04")).toHaveProperty("nextStep");
  });

  it("signing with a next step after the new closing date is refused", () => {
    const sign = { to: "under_contract", offerPrice: 150_000, agreedPrice: 160_000, closingOn: "2026-03-20" } as const;
    expect(moveProblems(deal(), { ...sign, nextStep: step("2026-03-20") }, "2026-03-04")).toEqual({});
    expect(moveProblems(deal(), { ...sign, nextStep: step("2026-03-21") }, "2026-03-04")).toHaveProperty("nextStep");
  });

  it("a next step can be set once the closing has passed", () => {
    expect(actionProblems(signed, plan("2026-03-24"), "agent", "2026-03-23")).toEqual({});
  });

  it("signing with a closing before the existing next step does not leave that step after closing", () => {
    const talking = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-25")]);
    const sign = toContract("2026-03-20");
    if (Object.keys(actionProblems(talking, sign, "agent", "2026-03-03")).length > 0) return; // refused: fine
    const after = replay([...talking, { ...sign, seq: 3, on: "2026-03-03", actor: "agent" } as (typeof talking)[number]]);
    expect(after.nextStep === null || after.nextStep.due <= "2026-03-20").toBe(true);
  });

  it("bringing the closing forward does not leave the next step after it", () => {
    const late = [...signed, ...history(["2026-03-03", plan("2026-03-18")]).map((e) => ({ ...e, seq: 4 }))];
    const sooner = { type: "closing_changed", closingOn: "2026-03-12", reason: "Buyer is ready" } as const;
    if (Object.keys(actionProblems(late, sooner, "agent", "2026-03-04")).length > 0) return; // refused: fine
    const after = replay([...late, { ...sooner, seq: 5, on: "2026-03-04", actor: "agent" }]);
    expect(after.nextStep === null || after.nextStep.due <= "2026-03-12").toBe(true);
  });
});
