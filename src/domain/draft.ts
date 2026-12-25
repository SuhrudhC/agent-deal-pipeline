import type { Day } from "./calendar";

/**
 * What a message to a seller may mention. Our estimates and Daniel's notes are not in here,
 * so neither the model nor a template can leak them.
 */
export interface SellerSafeFacts {
  sellerFirstName: string;
  agentName: string;
  address: string;
  /** Offer or agreed price the seller has already seen. */
  price: number | null;
  closingOn: Day | null;
  /** Daniel's own words about what to bring up. */
  mention: string;
}

export const MAX_DRAFT_LENGTH = 480;

const MONTHS =
  "january|february|march|april|may|june|july|august|september|october|november|december";
const MONTH_DAY = new RegExp(`\\b(${MONTHS}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "gi");
const SLASH_DATE = /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g;
const LOOSE_DATE =
  /\b(?:today|tonight|tomorrow|(?:next|this) (?:week|month|weekend)|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/gi;
const MONEY = /\$\s?\d[\d,]*(?:\.\d+)?\s?[km]?\b|\b\d[\d,]*(?:\.\d+)?\s?k\b|\b\d{1,3}(?:,\d{3})+\b|\b\d{5,}\b/gi;
const SPELLED_MONEY = /\b(?:hundred|thousand|million|grand)\b/i;
const STREET =
  /\b\d{2,6}\s+(?:[A-Z][a-z]+\s+){1,3}(?:St|Ln|Dr|Ct|Ave|Blvd|Rd|Way|Street|Lane|Drive|Court|Avenue|Boulevard|Road)\b/g;
const INTERNAL =
  /\b(?:arv|after[- ]repair|repair (?:estimate|cost|budget)s?|our (?:max|maximum|ceiling|limit)|profit|margin|spread|wholesale|investors?|assignment fee)\b/i;
const LINK = /https?:|www\./i;
const PLACEHOLDER = /\[[^\]]*\]|\{[^}]*\}/;

/** Everything in a draft that the record does not back up. Empty means it is safe to show. */
export function draftProblems(text: string, facts: SellerSafeFacts): string[] {
  const problems: string[] = [];
  const add = (found: string | undefined, why: string) => {
    if (found) problems.push(`"${found.trim()}" ${why}`);
  };

  const otherStreet = [...text.matchAll(STREET)].find(([street]) => !sameText(street, facts.address));
  add(otherStreet?.[0], "is not this property's address");

  const rest = text.replaceAll(facts.address, " ");
  const wrongMoney = [...rest.matchAll(MONEY)].find(([amount]) => toDollars(amount) !== facts.price);
  add(wrongMoney?.[0], "does not match a price the seller has seen");
  add(rest.match(SPELLED_MONEY)?.[0], "spells out an amount. Use figures so it can be checked");

  const wrongDate = [...rest.matchAll(MONTH_DAY)].find(
    ([, month, day]) => !isClosingDate(month!, Number(day), facts.closingOn),
  );
  const saidByAgent = (words: string) => facts.mention.toLowerCase().includes(words.toLowerCase());
  if (wrongDate && !saidByAgent(wrongDate[0])) add(wrongDate[0], "is not a date on this deal");
  const loose = [...rest.matchAll(SLASH_DATE), ...rest.matchAll(LOOSE_DATE)];
  add(loose.find(([words]) => !saidByAgent(words))?.[0], "is a date nobody has agreed to");

  add(rest.match(INTERNAL)?.[0], "is internal and must not reach the seller");
  add(rest.match(LINK)?.[0], "is a link");
  add(rest.match(PLACEHOLDER)?.[0], "is a blank left unfilled");
  if (text.trim().length === 0) problems.push("The message is empty");
  if (text.length > MAX_DRAFT_LENGTH) problems.push(`Longer than ${MAX_DRAFT_LENGTH} characters`);
  return problems;
}

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function toDollars(amount: string): number {
  const digits = Number(amount.replace(/[^\d.]/g, ""));
  if (/k\b/i.test(amount)) return digits * 1_000;
  if (/m\b/i.test(amount)) return digits * 1_000_000;
  return digits;
}

function isClosingDate(month: string, day: number, closingOn: Day | null): boolean {
  if (!closingOn) return false;
  const monthNumber = MONTHS.split("|").findIndex((name) => name.startsWith(month.slice(0, 3).toLowerCase())) + 1;
  return Number(closingOn.slice(5, 7)) === monthNumber && Number(closingOn.slice(8, 10)) === day;
}

/** Used when no model is available, or when the model's draft fails the checks. */
export function templateDraft(facts: SellerSafeFacts): string {
  const about = facts.mention.trim().replace(/[.!?]*$/, "");
  const middle = about ? `${about}.` : "I wanted to check in and see where things stand for you.";
  return `Hi ${facts.sellerFirstName}, it's ${facts.agentName} about ${facts.address}. ${middle} When is a good time to talk?`;
}
