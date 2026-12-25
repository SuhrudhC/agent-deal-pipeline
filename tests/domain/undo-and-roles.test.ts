import { describe, expect, it } from "vitest";
import { actionProblems } from "../../src/domain/actions";
import { type DealEvent, replay } from "../../src/domain/events";
import { type Action, created, history, kinds, noAnswer, plan, reached, step, toContract } from "./build";

const undo = (target: number): Action => ({ type: "undone", target });
const add = (events: DealEvent[], on: string, action: Action, actor: "agent" | "manager" = "agent") =>
  [...events, { ...action, seq: events.length + 1, on, actor } as DealEvent];

const start = history(["2026-03-02", created], ["2026-03-03", noAnswer("2026-03-04")]);
const signed = history(
  ["2026-03-02", created], ["2026-03-02", reached("2026-03-10")], ["2026-03-03", toContract("2026-03-20")],
  ["2026-03-03", { type: "contract_item_set", kind: "title_clear", due: "2026-03-12", done: false }],
);

describe("undo restores the deal exactly", () => {
  it.each<[string, DealEvent[], Action]>([
    ["a touch that reached the seller", start, reached("2026-03-12", true)],
    ["an unanswered touch", start, noAnswer("2026-03-12")],
    ["a pushed next step", start, plan("2026-03-12")],
    ["a move forward", start, { type: "moved", to: "offer_out", offerPrice: 140_000, nextStep: step("2026-03-09") }],
    ["a move back from under contract", signed, { type: "moved", to: "negotiating", reason: "Inspection" }],
    ["falling apart", signed, { type: "moved", to: "fell_apart", fellApartReason: "title", checkBackOn: "2026-05-01" }],
    ["a close", signed, { type: "moved", to: "closed", funded: true }],
    ["a changed closing date", signed, { type: "closing_changed", closingOn: "2026-03-30", reason: "Title delay" }],
  ])("after %s", (_name, before, action) => {
    const after = add(before, "2026-03-05", action);
    expect(replay(after)).not.toEqual(replay(before));
    expect(actionProblems(after, undo(after.length), "agent", "2026-03-05")).toEqual({});
    expect(replay(add(after, "2026-03-05", undo(after.length)))).toEqual(replay(before));
  });

  it("after a reopening", () => {
    const lost = add(signed, "2026-03-04", { type: "moved", to: "fell_apart", fellApartReason: "title" });
    const back = add(lost, "2026-03-05", { type: "moved", to: "under_contract", closingOn: "2026-04-10", nextStep: step("2026-03-06") });
    expect(replay(add(back, "2026-03-05", undo(back.length)))).toEqual(replay(lost));
  });
});

describe("an undone action counts for nothing", () => {
  it("the silence it had reset comes back", () => {
    const events = add(add(signed.slice(0, 2), "2026-03-06", reached("2026-03-06")), "2026-03-06", undo(3));
    expect(replay(events).lastContactOn).toBe("2026-03-02");
  });

  it("a lead whose only call was undone is new and not called again", () => {
    const events = history(["2026-03-02", created], ["2026-03-02", noAnswer("2026-03-03")], ["2026-03-02", undo(2)]);
    expect(kinds(replay(events), "2026-03-02")).toContain("new_not_called");
  });

  it("a wait that was undone can be used again", () => {
    const events = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-04")], ["2026-03-03", plan("2026-03-06", true)], ["2026-03-03", undo(3)]);
    expect(actionProblems(events, plan("2026-03-07", true), "agent", "2026-03-03")).toEqual({});
  });

  it("later actions build on the state without it", () => {
    const wrong = add(start, "2026-03-05", { type: "moved", to: "negotiating", offerPrice: 140_000 });
    const right = { type: "moved", to: "evaluating" } as const;
    const corrected = add(add(wrong, "2026-03-05", undo(3)), "2026-03-05", right);
    expect(replay(corrected)).toEqual(replay(add(start, "2026-03-05", right)));
  });
});

describe("who may undo what", () => {
  const asked = add(start, "2026-03-04", { type: "question_asked", text: "Any news?" }, "manager");

  it("the manager cannot undo the agent's action", () => {
    expect(actionProblems(start, undo(2), "manager", "2026-03-04")).not.toEqual({});
  });

  it("the manager can undo her own question, and the agent cannot undo it for her", () => {
    expect(actionProblems(asked, undo(3), "manager", "2026-03-04")).toEqual({});
    expect(actionProblems(asked, undo(3), "agent", "2026-03-04")).not.toEqual({});
  });

  it("only the latest action can be undone", () => {
    const later = add(start, "2026-03-04", plan("2026-03-06"));
    expect(actionProblems(later, undo(2), "agent", "2026-03-04")).not.toEqual({});
    expect(actionProblems(asked, undo(2), "agent", "2026-03-04")).not.toEqual({});
  });

  it("an action already undone, or one that never happened, cannot be undone", () => {
    const undone = add(start, "2026-03-04", undo(2));
    expect(actionProblems(undone, undo(2), "agent", "2026-03-04")).not.toEqual({});
    expect(actionProblems(start, undo(99), "agent", "2026-03-04")).not.toEqual({});
  });
});

describe("what a manager may do", () => {
  it.each<[string, Action]>([
    ["log a touch", reached("2026-03-06")],
    ["set the next step", plan("2026-03-06")],
    ["move a deal", { type: "moved", to: "negotiating", reason: "Inspection" }],
    ["close a deal", { type: "moved", to: "closed", funded: true }],
    ["end a deal", { type: "moved", to: "fell_apart", fellApartReason: "other" }],
    ["change the closing date", { type: "closing_changed", closingOn: "2026-03-30", reason: "Title delay" }],
    ["set a contract item", { type: "contract_item_set", kind: "title_clear", due: "2026-03-12", done: true }],
  ])("she cannot %s, though the agent can", (_name, action) => {
    expect(actionProblems(signed, action, "manager", "2026-03-04")).not.toEqual({});
    expect(actionProblems(signed, action, "agent", "2026-03-04")).toEqual({});
  });

  it("she cannot revise an offer or keep a stuck deal, though the agent can", () => {
    const talks = history(["2026-02-02", created], ["2026-02-02", { type: "moved", to: "negotiating", offerPrice: 140_000 }]);
    for (const action of [
      { type: "offer_revised", offerPrice: 145_000 },
      { type: "kept", until: "2026-03-06", reason: "Heirs signing" },
    ] as Action[]) {
      expect(actionProblems(talks, action, "manager", "2026-03-04")).not.toEqual({});
      expect(actionProblems(talks, action, "agent", "2026-03-04")).toEqual({});
    }
  });

  it("she can have one open question per deal, and ask again once it is answered", () => {
    const ask: Action = { type: "question_asked", text: "Any news?" };
    expect(actionProblems(start, ask, "manager", "2026-03-04")).toEqual({});
    const asked = add(start, "2026-03-04", ask, "manager");
    expect(actionProblems(asked, ask, "manager", "2026-03-04")).not.toEqual({});
    expect(actionProblems(asked, { type: "question_answered", text: "Soon" }, "agent", "2026-03-04")).toEqual({});
    const answered = add(asked, "2026-03-04", { type: "question_answered", text: "Soon" });
    expect(actionProblems(answered, ask, "manager", "2026-03-04")).toEqual({});
  });
});

describe("logging a touch", () => {
  it("is refused without a next step", () => {
    const bare = { type: "touched", channel: "call", outcome: "reached" } as unknown as Action;
    expect(actionProblems(start, bare, "agent", "2026-03-04")).toHaveProperty("nextStep");
  });

  it("sets the next step in the same action", () => {
    expect(replay(add(start, "2026-03-04", reached("2026-03-09"))).nextStep).toEqual(step("2026-03-09"));
  });
});
