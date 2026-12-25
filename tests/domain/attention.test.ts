import { describe, expect, it } from "vitest";
import { actionProblems } from "../../src/domain/actions";
import { ATTENTION_ORDER, attentionFor, isHandledToday } from "../../src/domain/attention";
import type { ContractItem, DealFacts } from "../../src/domain/deal";
import { replay } from "../../src/domain/events";
import type { LiveStage } from "../../src/domain/stages";
import { contract, created, deal, history, kinds, noAnswer, plan, reached, step, toContract } from "./build";

const today = "2026-03-04";
const item = (due: string, done = false): ContractItem => ({ kind: "title_clear", due, done });

describe("ranking", () => {
  it("follows the order in the plan", () => {
    expect([...ATTENTION_ORDER]).toEqual([
      "contract_late", "closing_now", "new_not_called", "overdue", "question", "not_answering",
      "kept_pushing", "quiet", "closing_soon", "due_today", "stuck", "check_back",
    ]);
  });

  it("lists every reason on a neglected lead, most urgent first", () => {
    const d = deal({
      createdOn: "2026-02-02", stageSince: "2026-02-02", lastContactOn: "2026-02-02",
      nextStep: step("2026-03-03"), openQuestion: "Any news?", missedInARow: 3, pushesSinceContact: 3,
    });
    expect(kinds(d, today)).toEqual(["overdue", "question", "not_answering", "kept_pushing", "quiet", "stuck"]);
  });

  it("puts a late contract item above a closing today, and both above everything else", () => {
    const d = contract({ closingOn: today, contractItems: [item("2026-03-03")], nextStep: step("2026-03-03"), openQuestion: "Ready?" });
    expect(kinds(d, today).slice(0, 4)).toEqual(["contract_late", "closing_now", "overdue", "question"]);
  });

  it("puts quiet above closing soon, and closing soon above due today", () => {
    const d = contract({ createdOn: "2026-02-02", lastContactOn: "2026-02-20", closingOn: "2026-03-07", nextStep: step(today) });
    expect(kinds(d, today)).toEqual(["quiet", "closing_soon", "due_today"]);
  });

  it("puts a new lead nobody has called above its own due date", () => {
    expect(kinds(replay(history(["2026-03-02", created])), "2026-03-02")).toEqual(["new_not_called", "due_today"]);
  });

  it("says nothing about a deal that is in good shape", () => {
    expect(attentionFor(deal({ lastContactOn: "2026-03-03" }), today)).toEqual([]);
  });

  it("gives every reason some words to show", () => {
    const d = deal({ nextStep: step("2026-03-03"), openQuestion: "Any news?", missedInARow: 3 });
    for (const a of attentionFor(d, today)) expect(a.text.trim()).not.toBe("");
  });
});

describe("contract dates", () => {
  it.each([
    ["the day before today", "2026-03-03", "contract_late"],
    ["today", "2026-03-04", "closing_now"],
    ["tomorrow", "2026-03-05", "closing_now"],
    ["two days out", "2026-03-06", "closing_soon"],
    ["three days out", "2026-03-07", "closing_soon"],
  ])("a closing %s is flagged correctly", (_name, closingOn, kind) => {
    expect(kinds(contract({ closingOn, nextStep: step("2026-03-05") }), today)[0]).toBe(kind);
  });

  it("a closing four days out is not flagged yet", () => {
    expect(kinds(contract({ closingOn: "2026-03-08", nextStep: step("2026-03-06") }), today)).toEqual([]);
  });

  it.each([
    ["2026-03-03", ["contract_late"]],
    ["2026-03-04", ["closing_soon"]],
    ["2026-03-06", ["closing_soon"]],
    ["2026-03-07", []],
  ])("an unfinished contract item due %s gives %j", (due, expected) => {
    expect(kinds(contract({ contractItems: [item(due)] }), today)).toEqual(expected);
  });

  it("a finished contract item is never flagged", () => {
    expect(kinds(contract({ contractItems: [item("2026-03-03", true), { ...item("2026-03-05", true), kind: "earnest_money" }] }), today)).toEqual([]);
  });

  it("finishing a late item clears it", () => {
    const events = history(
      ["2026-03-02", created], ["2026-03-02", reached("2026-03-20")], ["2026-03-02", toContract("2026-04-10")],
      ["2026-03-02", { type: "contract_item_set", kind: "title_clear", due: "2026-03-03", done: false }],
    );
    expect(kinds(replay(events), today)).toContain("contract_late");
    const done = replay([...events, { type: "contract_item_set", kind: "title_clear", due: "2026-03-03", done: true, seq: 5, on: today, actor: "agent" }]);
    expect(kinds(done, today)).not.toContain("contract_late");
  });

  it("an old closing date does not haunt a deal that went back to negotiating", () => {
    const d = replay(history(
      ["2026-03-02", created], ["2026-03-02", reached("2026-03-20")], ["2026-03-02", toContract("2026-03-10")],
      ["2026-03-09", { type: "moved", to: "negotiating", reason: "Inspection found foundation damage" }],
    ));
    expect(kinds(d, "2026-03-11")).not.toContain("contract_late");
  });
});

describe("single reasons", () => {
  it("a lead stays new until somebody tries it, even unanswered", () => {
    const fresh = history(["2026-03-02", created]);
    expect(kinds(replay(fresh), "2026-03-03")).toContain("new_not_called");
    const tried = history(["2026-03-02", created], ["2026-03-02", noAnswer("2026-03-03")]);
    expect(kinds(replay(tried), "2026-03-02")).not.toContain("new_not_called");
  });

  it("a next step is due on its day and overdue the day after", () => {
    const d = deal({ nextStep: step("2026-03-03") });
    expect(kinds(d, "2026-03-03")).toEqual(["due_today"]);
    expect(kinds(d, "2026-03-04")).toEqual(["overdue"]);
  });

  it("three tries in a row without an answer is not answering, two is not", () => {
    const two = [["2026-03-02", created], ["2026-03-02", noAnswer("2026-03-03")], ["2026-03-03", noAnswer("2026-03-04")]] as const;
    const h = (...more: Parameters<typeof history>) => history(...two.map(([on, a]) => [on, a] as [string, typeof a]), ...more);
    expect(kinds(replay(h()), "2026-03-03")).not.toContain("not_answering");
    expect(kinds(replay(h(["2026-03-04", noAnswer("2026-03-06")])), today)).toContain("not_answering");
    expect(replay(h(["2026-03-04", reached("2026-03-06")], ["2026-03-04", noAnswer("2026-03-06")])).missedInARow).toBe(1);
  });

  it("three pushes without contact is kept pushing, two is not", () => {
    const start = [["2026-03-02", created], ["2026-03-02", reached("2026-03-03")], ["2026-03-02", plan("2026-03-04")], ["2026-03-02", plan("2026-03-05")]] as [string, typeof created][];
    expect(kinds(replay(history(...start)), "2026-03-02")).not.toContain("kept_pushing");
    expect(kinds(replay(history(...start, ["2026-03-02", plan("2026-03-06")])), "2026-03-02")).toContain("kept_pushing");
    expect(kinds(replay(history(...start, ["2026-03-02", plan("2026-03-04")])), "2026-03-02")).not.toContain("kept_pushing");
    expect(kinds(replay(history(...start, ["2026-03-02", reached("2026-03-05")], ["2026-03-02", plan("2026-03-06")])), "2026-03-02")).not.toContain("kept_pushing");
  });

  it("an answered question is no longer flagged", () => {
    const asked = history(["2026-03-02", created], ["2026-03-02", reached("2026-03-20")], ["2026-03-03", { type: "question_asked", text: "Why so slow?" }, "manager"]);
    expect(kinds(replay(asked), "2026-03-03")).toEqual(["question"]);
    const answered = replay([...asked, { type: "question_answered", text: "Probate", seq: 4, on: "2026-03-03", actor: "agent" }]);
    expect(kinds(answered, "2026-03-03")).toEqual([]);
  });
});

describe("stuck", () => {
  it.each<[LiveStage, string, string]>([
    ["lead", "2026-03-16", "2026-03-17"],
    ["evaluating", "2026-03-09", "2026-03-10"],
    ["offer_out", "2026-03-09", "2026-03-10"],
    ["negotiating", "2026-03-12", "2026-03-13"],
  ])("a %s deal is stuck one calendar day past its stage limit, not at it", (stage, atLimit, onePast) => {
    const d = (day: string) => deal({ stage, offerPrice: 150_000, lastContactOn: day });
    expect(kinds(d(atLimit), atLimit)).not.toContain("stuck");
    expect(kinds(d(onePast), onePast)).toContain("stuck");
  });

  it("a deal under contract is never stuck", () => {
    expect(kinds(contract({ stageSince: "2025-12-01" }), today)).not.toContain("stuck");
  });

  it("moving stage restarts the clock", () => {
    const d = replay(history(["2026-02-02", created], ["2026-03-03", { type: "moved", to: "evaluating" }]));
    expect(d.stageSince).toBe("2026-03-03");
    expect(kinds(d, "2026-03-10")).not.toContain("stuck");
  });

  const old = history(["2026-02-02", created], ["2026-02-02", reached("2026-03-20")]);

  it("can be kept for up to five more days, with a reason", () => {
    expect(actionProblems(old, { type: "kept", until: "2026-03-09", reason: "Heirs signing" }, "agent", today)).toEqual({});
    expect(actionProblems(old, { type: "kept", until: "2026-03-10", reason: "Heirs signing" }, "agent", today)).toHaveProperty("until");
    expect(actionProblems(old, { type: "kept", until: "2026-03-09", reason: "" }, "agent", today)).toHaveProperty("reason");
  });

  it("keeping it hides stuck until the keep runs out, and hides nothing else", () => {
    const d = replay([...old, { type: "kept", until: "2026-03-09", reason: "Heirs signing", seq: 3, on: today, actor: "agent" }]);
    expect(kinds(d, "2026-03-08")).toEqual(["quiet"]);
    expect(kinds(d, "2026-03-10")).toEqual(["quiet", "stuck"]);
  });
});

describe("deals that are over", () => {
  const lost = (checkBackOn: string | null): DealFacts =>
    deal({ stage: "fell_apart", nextStep: step("2026-03-02"), missedInARow: 5, stageSince: "2026-01-01", fellApart: { reason: "price_gap", from: "lead", checkBackOn } });

  it("a lost deal comes back when its check back date arrives and stays until dealt with", () => {
    expect(kinds(lost("2026-03-05"), today)).toEqual([]);
    expect(kinds(lost("2026-03-04"), today)).toEqual(["check_back"]);
    expect(kinds(lost("2026-03-03"), today)).toEqual(["check_back"]);
  });

  it("a lost deal with no check back date stays away", () => {
    expect(kinds(lost(null), today)).toEqual([]);
  });

  it("a closed deal is never flagged for silence, dates or old next steps", () => {
    expect(kinds(contract({ stage: "closed", closingOn: "2026-03-01", nextStep: step("2026-03-01"), contractItems: [item("2026-03-01")], missedInARow: 4 }), "2026-04-01")).toEqual([]);
  });
});

describe("handled today", () => {
  const quiet = { createdOn: "2026-02-02", lastContactOn: "2026-02-20", lastTouchOn: today };

  it("a touch today with a later next step handles the row, answered or not, and its flag remains", () => {
    const d = replay(history(["2026-02-02", created], ["2026-02-02", reached("2026-02-04")], ["2026-03-04", noAnswer("2026-03-05")]));
    expect(isHandledToday(d, today)).toBe(true);
    expect(kinds(d, today)).toContain("quiet");
  });

  it("it comes back tomorrow if it is still past the limit", () => {
    const d = replay(history(["2026-02-02", created], ["2026-02-02", reached("2026-02-04")], ["2026-03-04", noAnswer("2026-03-20")]));
    expect(isHandledToday(d, "2026-03-05")).toBe(false);
    expect(kinds(d, "2026-03-05")).toContain("quiet");
  });

  it("a touch with the next step still today does not handle it", () => {
    expect(isHandledToday(deal({ ...quiet, nextStep: step(today) }), today)).toBe(false);
  });

  it("moving the next step without a touch does not handle it", () => {
    expect(isHandledToday(deal({ ...quiet, lastTouchOn: "2026-03-03", nextStep: step("2026-03-06") }), today)).toBe(false);
  });

  it("a touch does not clear a passed closing or a late contract item", () => {
    const touched = { lastTouchOn: today, lastContactOn: today, nextStep: step("2026-03-06") };
    expect(isHandledToday(contract({ ...touched, closingOn: "2026-03-03" }), today)).toBe(false);
    expect(isHandledToday(contract({ ...touched, contractItems: [item("2026-03-03")] }), today)).toBe(false);
  });

  it("a touch does handle a closing that is tomorrow", () => {
    expect(isHandledToday(contract({ lastTouchOn: today, lastContactOn: today, closingOn: "2026-03-05", nextStep: step("2026-03-05") }), today)).toBe(true);
  });
});
