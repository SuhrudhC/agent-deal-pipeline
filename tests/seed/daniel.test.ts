import { describe, expect, it } from "vitest";
import { actionProblems } from "@/domain/actions";
import { attentionFor, ATTENTION_ORDER, type AttentionKind } from "@/domain/attention";
import { addDays, type Day } from "@/domain/calendar";
import { replay, type DealEvent } from "@/domain/events";
import { isLive } from "@/domain/stages";
import { DANIEL } from "@/seed/daniel";
import { property } from "@/seed/properties";
import { tell } from "@/seed/story";

const MONDAY = "2026-12-28";
const week = Array.from({ length: 7 }, (_, index) => addDays(MONDAY, index));

const historyOf = (id: string, today: Day): DealEvent[] => {
  const story = DANIEL.find((entry) => entry.propertyId === id)!;
  return tell(story.started, property(id).list_price, story.lines, today);
};
const topReason = (id: string, today: Day) =>
  attentionFor(replay(historyOf(id, today)), today)[0]?.kind;

/** Which seed deal shows off which reason. */
const EXPECTED: Record<AttentionKind, string[]> = {
  contract_late: ["P012"],
  closing_now: ["P009"],
  new_not_called: ["P018", "P021"],
  overdue: ["P004", "P013"],
  question: ["P003"],
  not_answering: ["P023"],
  kept_pushing: ["P030"],
  quiet: ["P017", "P026"],
  closing_soon: ["P022"],
  due_today: ["P001", "P024"],
  stuck: ["P019"],
  check_back: ["P016"],
};

describe.each(week)("Daniel's seed deals for a visitor arriving %s", (today) => {
  it("contain nothing the app itself would have refused", () => {
    const refused = DANIEL.flatMap(({ propertyId }) => {
      const events = historyOf(propertyId, today);
      return events.slice(1).flatMap((event, index) => {
        const earlier = events.slice(0, index + 1);
        const { seq, on, actor, ...action } = event;
        if (action.type === "created") return [`${propertyId} #${seq} created twice`];
        const outOfOrder = on < earlier.at(-1)!.on ? ["out of order"] : [];
        const problems = Object.values(actionProblems(earlier, action, actor, on));
        return [...outOfOrder, ...problems].map((why) => `${propertyId} #${seq}: ${why}`);
      });
    });
    expect(refused).toEqual([]);
  });

  it("show every kind of attention, and leave the healthy deals alone", () => {
    const actual = Object.fromEntries(ATTENTION_ORDER.map((kind) => [kind, [] as string[]]));
    for (const { propertyId } of DANIEL) {
      const kind = topReason(propertyId, today);
      if (kind) actual[kind]!.push(propertyId);
    }
    for (const ids of Object.values(actual)) ids.sort();
    expect(actual).toEqual(EXPECTED);
  });

  it("leave him with about 30 live deals", () => {
    const live = DANIEL.filter(({ propertyId }) =>
      isLive(replay(historyOf(propertyId, today)).stage),
    );
    expect(live).toHaveLength(27);
  });
});
