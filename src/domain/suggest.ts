import { addDays, isDay, isSunday, type Day } from "./calendar";
import type { NextStep } from "./deal";
import type { TouchOutcome } from "./events";
import type { LiveStage } from "./stages";

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS =
  "january|february|march|april|may|june|july|august|september|october|november|december".split("|");
const MONTH = [...MONTHS, ...MONTHS.map((name) => `${name.slice(0, 3)}\\.?`), "sept\\.?"].join("|");
/** "Nov 3" said in December means last month, not a plan eleven months away. */
const FURTHEST_AHEAD = 180;

/** Finds the first date in a plain sentence, such as "call her back Thursday". Always from today on. */
export function dayInText(text: string, today: Day): Day | null {
  const words = text.toLowerCase();
  const found = [
    match(words, /\btoday\b/, () => today),
    match(words, /\btomorrow\b/, () => addDays(today, 1)),
    match(words, /\bin (\d{1,2}) days?\b/, ([, count]) => addDays(today, Number(count))),
    match(words, /\bnext week\b/, () => addDays(today, 7)),
    match(words, new RegExp(`\\b(${WEEKDAYS.join("|")})\\b`), ([, name]) => nextWeekday(name!, today)),
    match(words, new RegExp(`\\b(${MONTH}) (\\d{1,2})(?:st|nd|rd|th)?\\b`), ([, month, day]) =>
      nextMonthDay(MONTHS.findIndex((name) => name.startsWith(month!.slice(0, 3))) + 1, Number(day), today),
    ),
  ].filter((entry) => entry !== null);
  return found.sort((a, b) => a.at - b.at)[0]?.day ?? null;
}

function match(text: string, pattern: RegExp, toDay: (found: RegExpMatchArray) => Day | null) {
  const found = text.match(pattern);
  const day = found && toDay(found);
  return found && day ? { at: found.index ?? 0, day } : null;
}

function nextWeekday(name: string, today: Day): Day {
  const now = new Date(`${today}T00:00:00Z`).getUTCDay();
  return addDays(today, (WEEKDAYS.indexOf(name) - now + 6) % 7 + 1);
}

function nextMonthDay(month: number, day: number, today: Day): Day | null {
  const pad = (value: number) => String(value).padStart(2, "0");
  const year = Number(today.slice(0, 4));
  const thisYear = `${year}-${pad(month)}-${pad(day)}`;
  const candidate = thisYear >= today ? thisYear : `${year + 1}-${pad(month)}-${pad(day)}`;
  return isDay(candidate) && candidate <= addDays(today, FURTHEST_AHEAD) ? candidate : null;
}

const AFTER_REACHING: Record<LiveStage, { what: string; days: number }> = {
  lead: { what: "Walk the house", days: 2 },
  evaluating: { what: "Send our offer", days: 2 },
  offer_out: { what: "Call for an answer", days: 2 },
  negotiating: { what: "Call with our answer", days: 1 },
  under_contract: { what: "Check in with title", days: 3 },
};

/** A starting point Daniel can accept with one tap. Never lands on a Sunday. */
export function suggestNextStep(
  stage: LiveStage,
  outcome: TouchOutcome,
  today: Day,
  closingOn: Day | null,
): NextStep {
  const { what, days } = outcome === "no_answer" ? { what: "Try again", days: 1 } : AFTER_REACHING[stage];
  const wanted = addDays(today, days);
  const due = isSunday(wanted) ? addDays(wanted, 1) : wanted;
  const closingAhead = closingOn !== null && closingOn >= today;
  return { what, due: closingAhead && due > closingOn ? closingOn : due };
}
