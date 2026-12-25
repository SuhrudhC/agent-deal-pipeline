import { describe, expect, it } from "vitest";
import { addDays, addWorkingDays, centralDay, daysBetween, isDay, workingDaysBetween } from "../../src/domain/calendar";

describe("today is US Central", () => {
  it.each([
    ["one second before midnight in winter", "2026-01-15T05:59:59Z", "2026-01-14"],
    ["midnight in winter", "2026-01-15T06:00:00Z", "2026-01-15"],
    ["one second before midnight in summer", "2026-07-15T04:59:59Z", "2026-07-14"],
    ["midnight in summer", "2026-07-15T05:00:00Z", "2026-07-15"],
    ["just before the day the clocks go forward", "2026-03-08T05:59:59Z", "2026-03-07"],
    ["the start of the day the clocks go forward", "2026-03-08T06:00:00Z", "2026-03-08"],
    ["the end of the day the clocks go forward", "2026-03-09T04:59:59Z", "2026-03-08"],
    ["the day after the clocks go forward", "2026-03-09T05:00:00Z", "2026-03-09"],
    ["just before the day the clocks go back", "2026-11-01T04:59:59Z", "2026-10-31"],
    ["the start of the day the clocks go back", "2026-11-01T05:00:00Z", "2026-11-01"],
    ["the end of the day the clocks go back", "2026-11-02T05:59:59Z", "2026-11-01"],
    ["the day after the clocks go back", "2026-11-02T06:00:00Z", "2026-11-02"],
  ])("knows the date at %s", (_name, instant, day) => {
    expect(centralDay(new Date(instant))).toBe(day);
  });
});

describe("counting days", () => {
  it.each([
    ["2026-03-07", "2026-03-09", 2],
    ["2026-10-31", "2026-11-02", 2],
    ["2026-03-01", "2026-04-01", 31],
    ["2026-03-09", "2026-03-07", -2],
    ["2026-03-08", "2026-03-08", 0],
  ])("counts calendar days from %s to %s as %i", (from, to, n) => {
    expect(daysBetween(from, to)).toBe(n);
  });

  it.each([
    ["2026-03-07", 1, "2026-03-08"],
    ["2026-03-08", 1, "2026-03-09"],
    ["2026-10-31", 1, "2026-11-01"],
    ["2026-11-01", 1, "2026-11-02"],
    ["2026-03-09", -2, "2026-03-07"],
    ["2026-12-31", 1, "2027-01-01"],
  ])("adds to %s %i day(s) and lands on %s", (from, n, to) => {
    expect(addDays(from, n)).toBe(to);
  });

  it.each([
    ["2026-03-02", "2026-03-02", 0],
    ["2026-03-02", "2026-03-07", 5],
    ["2026-03-07", "2026-03-08", 0],
    ["2026-03-07", "2026-03-09", 1],
    ["2026-03-08", "2026-03-09", 1],
    ["2026-03-02", "2026-03-16", 12],
    ["2026-10-31", "2026-11-02", 1],
  ])("counts Monday to Saturday days after %s up to %s as %i", (from, to, n) => {
    expect(workingDaysBetween(from, to)).toBe(n);
  });

  it("accepts real dates and rejects impossible or malformed ones", () => {
    expect(isDay("2026-03-08")).toBe(true);
    expect(isDay("2028-02-29")).toBe(true);
    for (const bad of ["2026-02-29", "2026-02-30", "2026-13-01", "2026-3-8", "", "tomorrow"]) {
      expect(isDay(bad), bad).toBe(false);
    }
  });
});

describe("looking ahead in working days", () => {
  it("steps over Sunday, and matches how silence is counted", () => {
    expect(addWorkingDays("2026-12-25", 1)).toBe("2026-12-26");
    expect(addWorkingDays("2026-12-25", 2)).toBe("2026-12-28");
    for (let count = 0; count < 15; count++) {
      expect(workingDaysBetween("2026-12-25", addWorkingDays("2026-12-25", count))).toBe(count);
    }
  });
});
