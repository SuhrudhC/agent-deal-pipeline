import { describe, expect, it } from "vitest";
import { dayInText, suggestNextStep } from "../../src/domain/suggest";

const MONDAY = "2026-12-28";

describe("finding a date in a note", () => {
  it.each([
    ["call her back Thursday", "2026-12-31"],
    ["he said Monday works", "2027-01-04"],
    ["tomorrow after work", "2026-12-29"],
    ["try again in 3 days", "2026-12-31"],
    ["closing moved to January 5", "2027-01-05"],
    ["back on Jan. 5th", "2027-01-05"],
    ["back from a trip on Nov 3", null],
    ["she signed Dec 23", null],
    ["she owns 1/2 of it with her brother", null],
    ["the house is marked 2 on the map", null],
    ["maybe 3 weeks", null],
    ["spoke today, call back Thursday", "2026-12-31"],
    ["call again today", "2026-12-28"],
    ["his wife had surgery last Tuesday", null],
    ["back in two weeks", "2027-01-11"],
    ["try him in a week", "2027-01-04"],
    ["Friday, or tomorrow if it rains", "2027-01-01"],
    ["wants 315 and a fast close", null],
    ["maybe she sold it", null],
  ])("%s", (text, expected) => expect(dayInText(text, MONDAY)).toBe(expected));
});

describe("suggested next steps", () => {
  it("keep a plan that is still ahead, and replace one that is due", () => {
    const meet = { what: "Meet Gloria at the title office", due: "2026-12-29" };
    expect(suggestNextStep("under_contract", "reached", MONDAY, "2026-12-29", meet)).toEqual(meet);
    expect(suggestNextStep("lead", "reached", MONDAY, null, { what: "First call", due: MONDAY }).what).toBe("Walk the house");
  });
  it("never land on a Sunday", () => {
    expect(suggestNextStep("lead", "reached", "2027-01-01", null).due).toBe("2027-01-04");
  });
  it("never land after a closing that is still ahead", () => {
    expect(suggestNextStep("under_contract", "reached", MONDAY, "2026-12-29").due).toBe("2026-12-29");
  });
});
