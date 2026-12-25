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
  "january|february|march|april|may|june|july|august|september|october|november|december".split("|");
const WEEKDAYS = "sunday|monday|tuesday|wednesday|thursday|friday|saturday".split("|");
const MONTH = [...MONTHS, "jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec"].join("|");

const MONEY =
  /\$\s?\d[\d,]*(?:\.\d+)?\s?[km]?\b|\b\d[\d,]*(?:\.\d+)?\s?(?:k|thou|thousand|grand|m|mil|million)\b|\b\d{1,3}(?:,\d{3})+\b|\b\d{5,}\b|\b(?:up to|at|for|do|around|about|offer(?:ing)?) \d{3}\b(?![,.]\d)(?! \w+ (?:st|ln|dr|ct|ave|blvd|rd)\b)/gi;
const SPELLED_MONEY = /\b(?:hundred|thousand|million|grand)\b/gi;
const DATES = [
  new RegExp(`\\b(?:${MONTH})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4})?`, "gi"),
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTH})\\b(?:,?\\s+\\d{4})?`, "gi"),
  /\b\d{4}-\d{2}-\d{2}\b/g,
  /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g,
  /\bon the \d{1,2}(?:st|nd|rd|th)\b/gi,
];
const LOOSE_DATES = [
  /\b(?:today|tonight|tomorrow|(?:next|this) (?:week|month|weekend)|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/gi,
  /\bin (?:\d+|a few|two|three) (?:days?|weeks?)\b/gi,
  /\b(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b/g,
];
/** "Thanks for talking today" looks back. It promises nothing. */
const LOOKING_BACK =
  /\b(?:thanks|thank you|spoke|talked|called|met|tried)\b(?:(?!\b(?:will|can|close|closing|have|get|to)\b)[^.!?,]){0,40}\btoday\b/gi;

const STREET_ENDS: Record<string, string> = {
  street: "st", lane: "ln", drive: "dr", court: "ct", avenue: "ave", boulevard: "blvd", road: "rd",
};
const STREETS = [
  /\b\d{2,6}\s+(?:[A-Z][a-z]+\s+){1,3}(?:Way|Drive|Court)\b/g,
  /\b\d{2,6}\s+(?:[a-z]+\s+){1,3}(?:st|ln|dr|ct|ave|blvd|rd|street|lane|avenue|boulevard|road)\b/gi,
];
const INTERNAL =
  /\b(?:arv|after[- ]repair|repairs?|rehab|our (?:max|maximum|ceiling|limit)|profits?|margins?|spreads?|wholesal\w*|resale(?: value)?|resell\w*|flip\w*|end buyer|investors?|assignment fee)\b/gi;
const CLAIMS =
  /\b(?:guarante\w*|promis\w*|foreclos\w*|evict\w*|lawsuit|legal action|lawyers?|liens?|title (?:is|was|has been|will be) clear\w*|penalt\w*|last chance|final offer|or else|repossess\w*|the bank will)\b/gi;
/** The model once wrote "I'm at 5139 Elm St" to a seller at home. */
const WHEREABOUTS = /\bI(?:['’]?m| am| was)(?: \w+)? (?:at|outside|near|by|in front of)\b/gi;
/** Daniel works for the buyer. Telling a seller otherwise is untrue, and a legal problem. */
const REPRESENTS = /\byour (?:\w+ )?(?:agent|realtor|broker|representative)\b/gi;
const LINK = /https?:|www\./gi;
const PLACEHOLDER = /\[[^\]]*\]|\{[^}]*\}/g;

/**
 * Everything in a draft that the record does not back up. Empty means it is safe to show.
 * `strict` is for the model's drafts: any number left unexplained is refused, not only odd ones.
 */
export function draftProblems(text: string, facts: SellerSafeFacts, strict = false): string[] {
  const problems: string[] = [];
  const add = (found: readonly string[], why: string) => {
    for (const words of new Set(found.map((entry) => entry.trim()))) problems.push(`"${words}" ${why}`);
  };
  const saidByAgent = (words: string) => containsWords(facts.mention, words);

  const streets = findAll(text, STREETS);
  const own = streetKey(facts.address);
  add(streets.filter((street) => !streetKey(street).endsWith(own)), "is not this property's address");

  let rest = streets.reduce((left, street) => left.replaceAll(street, " "), text.replaceAll(facts.address, " "));
  rest = rest.replace(/\b[A-Z]{2} \d{5}\b/g, " ").replace(/\bthanks a million\b/gi, " ");
  if (facts.closingOn) rest = rest.replace(closingPattern(facts.closingOn), " ");

  add(
    findAll(rest, DATES).filter((date) => !saidByAgent(date)),
    "is not a date on this deal",
  );
  const looking = rest.replace(LOOKING_BACK, " ");
  add(
    findAll(looking, LOOSE_DATES).filter((words) => !saidByAgent(words)),
    "is a date nobody has agreed to",
  );
  for (const pattern of [...DATES, ...LOOSE_DATES]) rest = rest.replace(pattern, " ");

  const amounts = findAll(rest, [MONEY]);
  add(amounts.filter((amount) => toDollars(amount) !== facts.price), "does not match a price the seller has seen");
  rest = rest.replace(MONEY, " ");
  add(findAll(rest, [SPELLED_MONEY]), "spells out an amount. Use figures so it can be checked");
  if (strict) {
    // A note such as "arv 310, repairs 45" must not make its numbers sayable.
    const noteIsInternal = findAll(facts.mention, [INTERNAL]).length > 0;
    add(findAll(text, [WHEREABOUTS]), "says where you are, which the record does not know");
    const numbers = findAll(rest, [/\d+(?:\s?[ap]m)?/gi]);
    add(numbers.filter((number) => noteIsInternal || !saidByAgent(number)), "is a number the record does not have");
  }

  add(findAll(rest, [INTERNAL]), "is internal and must not reach the seller");
  add(findAll(rest, [CLAIMS]), "is a promise, a threat or a legal claim. Talk about it by phone");
  add(findAll(rest, [REPRESENTS]), "is not true. You work for the buyer");
  add(findAll(rest, [LINK]), "is a link");
  add(findAll(rest, [PLACEHOLDER]), "is a blank left unfilled");
  if (text.trim().length === 0) problems.push("The message is empty");
  if (text.length > MAX_DRAFT_LENGTH) problems.push(`Longer than ${MAX_DRAFT_LENGTH} characters`);
  return problems;
}

const findAll = (text: string, patterns: readonly RegExp[]): string[] =>
  patterns.flatMap((pattern) => [...text.matchAll(pattern)].map(([found]) => found));

function containsWords(text: string, words: string): boolean {
  const escaped = words.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w/])${escaped}(?![\\w/])`, "i").test(text);
}

/** "5139 Elm Street" and "5139 elm st" are the same place. */
const streetKey = (street: string) =>
  street
    .toLowerCase()
    .split(/\s+/)
    .map((word) => STREET_ENDS[word] ?? word)
    .join(" ");

function toDollars(amount: string): number {
  const digits = Number(amount.replace(/[^\d.]/g, ""));
  if (/\d\s?(?:k|thou|thousand|grand)\b/i.test(amount)) return digits * 1_000;
  if (/\d\s?(?:m|mil|million)\b/i.test(amount)) return digits * 1_000_000;
  // "We can do 290" means thousands to anyone who sells houses.
  return /[a-z] \d{3}$/i.test(amount) ? digits * 1_000 : digits;
}

/** Every ordinary way to write the closing date. A wrong weekday or year does not match. */
function closingPattern(closingOn: Day): RegExp {
  const [year, month, day] = closingOn.split("-").map(Number) as [number, number, number];
  const name = MONTHS[month - 1]!;
  const weekday = WEEKDAYS[new Date(`${closingOn}T00:00:00Z`).getUTCDay()]!;
  const names = `(?:${name}|${name.slice(0, 3)}\\.?${name === "september" ? "|sept\\.?" : ""})`;
  const date = `0?${day}(?:st|nd|rd|th)?`;
  const inWords = `(?:${names} ${date}|${date} (?:of )?${names})(?:,? ${year})?`;
  const inFigures = `0?${month}/0?${day}(?:/(?:${year}|${year % 100}))?`;
  return new RegExp(
    `\\b(?:(?:${weekday}|${weekday.slice(0, 3)}\\.?),? )?(?:${inWords}|${inFigures}|${closingOn})(?![\\w/-]|,? \\d{4})`,
    "gi",
  );
}

/**
 * What the model is asked. Kept loose on purpose: given a list of rules, a reasoning model argues with
 * itself about every word. `draftProblems` enforces the rules, so the model does not have to.
 * Prices and dates are left out, because a message that needs them should be a call.
 */
export function draftPrompt(facts: SellerSafeFacts): string {
  // A note such as "arv 310, repairs 45" is for Daniel. It never leaves the app.
  const topic = facts.mention && findAll(facts.mention, [INTERNAL]).length === 0 ? ` Topic: ${facts.mention}.` : "";
  return `Write one short, friendly text to ${facts.sellerFirstName} from ${facts.agentName}, who would like to buy their house at ${facts.address}.${topic} Ask when is a good time to talk. Reply with only the text.`;
}

/**
 * Used when no model is available, or when the model's draft fails the checks.
 * It leaves out Daniel's note, which is often an instruction and not something to say to a seller.
 */
export function templateDraft(facts: SellerSafeFacts): string {
  return `Hi ${facts.sellerFirstName}, it's ${facts.agentName} about ${facts.address}. I wanted to check in and see where things stand for you. When is a good time to talk?`;
}
