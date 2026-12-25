import type { AgentId } from "@/domain/agents";
import { LIVE_STAGES, stageIndex, type FellApartReason, type LiveStage } from "@/domain/stages";
import { move, next, reached, type Line } from "./story";

/** A generated deal. Unlike Daniel's, these are built from a pattern, so Priya has a team to read. */
export interface TeamDeal {
  agent: AgentId;
  started: number;
  askingPrice: number;
  lines: Line[];
}

type Ending =
  | { kind: "live"; lastContact: number; nextDue: number }
  | { kind: "closed" }
  | { kind: "fell_apart"; reason: FellApartReason };

interface Pattern {
  agent: AgentId;
  /** The last live stage it reached. */
  reaches: LiveStage;
  /** Days spent in each stage, first to last. */
  stays: number[];
  /** Days ago it ended. Zero for live deals. */
  endedAgo: number;
  asking: number;
  ending: Ending;
}

const NEXT_WORDS: Record<LiveStage, string> = {
  lead: "Walk the house",
  evaluating: "Send our offer",
  offer_out: "Call for an answer",
  negotiating: "Agree the price",
  under_contract: "Confirm closing with title",
};

const OFFER_SHARE = 0.91;
const AGREED_SHARE = 0.94;
const LIVE_CLOSING_IN = 18;
const toHundred = (amount: number) => Math.round(amount / 100) * 100;

function build({ agent, reaches, stays, endedAgo, asking, ending }: Pattern): TeamDeal {
  const path = LIVE_STAGES.slice(0, stageIndex(reaches) + 1);
  const started = -endedAgo - stays.reduce((total, days) => total + days, 0);
  const closing = ending.kind === "live" ? LIVE_CLOSING_IN : -endedAgo;

  let day = started;
  const lines = path.flatMap((stage, index): Line[] => {
    const entered = day;
    day += stays[index] ?? 0;
    const plan = next(day, NEXT_WORDS[stage]);
    if (stage === "lead") return [reached(entered, "call", plan)];
    const price = {
      ...(stage === "offer_out" ? { offerPrice: toHundred(asking * OFFER_SHARE) } : {}),
      ...(stage === "under_contract" ? { agreedPrice: toHundred(asking * AGREED_SHARE), closing } : {}),
    };
    return [move(entered, stage, { ...price, next: plan }), reached(entered, "call", plan)];
  });
  return { agent, started, askingPrice: asking, lines: [...lines, ...end(ending, reaches, -endedAgo)] };
}

function end(ending: Ending, stage: LiveStage, day: number): Line[] {
  switch (ending.kind) {
    case "closed":
      return [move(day, "closed", { funded: true })];
    case "fell_apart":
      return [move(day, "fell_apart", { fellApartReason: ending.reason })];
    case "live":
      return [reached(ending.lastContact, "call", next(ending.nextDue, NEXT_WORDS[stage]))];
  }
}

const live = (lastContact: number, nextDue: number): Ending => ({ kind: "live", lastContact, nextDue });
const closed: Ending = { kind: "closed" };
const lost = (reason: FellApartReason): Ending => ({ kind: "fell_apart", reason });

const row = (
  agent: AgentId,
  reaches: LiveStage,
  stays: number[],
  endedAgo: number,
  asking: number,
  ending: Ending,
): Pattern => ({ agent, reaches, stays, endedAgo, asking, ending });

/** Offers are where this team loses deals and time. Priya's page should make that obvious. */
export const TEAM: TeamDeal[] = [
  // Live, Marcus
  row("marcus", "lead", [2], 0, 171000, live(-1, 2)),
  row("marcus", "evaluating", [2, 4], 0, 208000, live(-1, 1)),
  row("marcus", "offer_out", [3, 5, 13], 0, 246000, live(-1, 3)),
  row("marcus", "offer_out", [2, 4, 11], 0, 189000, live(-8, -5)),
  row("marcus", "negotiating", [3, 4, 6, 4], 0, 264000, live(-1, 1)),
  row("marcus", "under_contract", [2, 5, 4, 5, 2], 0, 152000, live(-1, 3)),
  // Live, Elena
  row("elena", "lead", [1], 0, 134000, live(-1, 1)),
  row("elena", "evaluating", [3, 3], 0, 297000, live(-1, 2)),
  row("elena", "offer_out", [2, 4, 12], 0, 223000, live(-1, 1)),
  row("elena", "negotiating", [2, 5, 7, 5], 0, 178000, live(-7, -4)),
  row("elena", "under_contract", [2, 3, 5, 4, 2], 0, 241000, live(-1, 2)),
  // Closed
  row("daniel", "under_contract", [3, 5, 6, 5, 18], 3, 187000, closed),
  row("daniel", "under_contract", [2, 4, 8, 6, 21], 19, 142000, closed),
  row("daniel", "under_contract", [4, 6, 9, 4, 16], 41, 231000, closed),
  row("marcus", "under_contract", [2, 5, 7, 7, 20], 5, 204000, closed),
  row("marcus", "under_contract", [3, 4, 10, 5, 15], 33, 119000, closed),
  row("elena", "under_contract", [2, 4, 5, 6, 19], 12, 266000, closed),
  row("elena", "under_contract", [1, 5, 6, 4, 17], 27, 158000, closed),
  row("elena", "under_contract", [3, 3, 7, 5, 22], 50, 193000, closed),
  // Fell apart
  row("daniel", "lead", [9], 22, 164000, lost("stopped_answering")),
  row("daniel", "offer_out", [3, 6, 14], 8, 212000, lost("price_gap")),
  row("daniel", "offer_out", [2, 5, 16], 30, 277000, lost("sold_elsewhere")),
  row("daniel", "under_contract", [2, 5, 6, 5, 12], 15, 175000, lost("buyer_backed_out")),
  row("marcus", "lead", [12], 11, 143000, lost("stopped_answering")),
  row("marcus", "evaluating", [3, 7], 25, 228000, lost("condition")),
  row("marcus", "offer_out", [2, 4, 12], 4, 196000, lost("price_gap")),
  row("marcus", "offer_out", [4, 6, 15], 37, 251000, lost("sold_elsewhere")),
  row("elena", "lead", [7], 16, 126000, lost("seller_changed_mind")),
  row("elena", "offer_out", [2, 5, 13], 6, 219000, lost("price_gap")),
  row("elena", "offer_out", [3, 4, 11], 29, 184000, lost("seller_changed_mind")),
  row("elena", "negotiating", [2, 4, 8, 11], 20, 203000, lost("price_gap")),
].map(build);

const SELLERS = [
  "Ada Lockhart", "Bruno Castillo", "Celeste Warner", "Dorian Pike", "Edith Navarro", "Felix Osei",
  "Greta Holloway", "Hector Salinas", "Imogen Bates", "Jerome Whitaker", "Katya Morozov", "Lamar Jeffries",
  "Miriam Stone", "Neville Grant", "Opal Freeman", "Preston Yates", "Queenie Marsh", "Rafael Dominguez",
  "Selma Hart", "Tobias Reed", "Ursula Finch", "Vernon Slade", "Winona Ballard", "Xavier Prince",
  "Yvette Calloway", "Zachary Boone", "Bettina Cole", "Carlton Webb", "Delphine Roy", "Emmett Vaughn",
  "Fiona Mercer",
];
const STREETS = ["Larkspur Ln", "Quarry Rd", "Bluebonnet Dr", "Foxglove Ct", "Millstone Ave", "Harbor St"];
const CITIES = [["Dallas", "TX"], ["Atlanta", "GA"], ["Memphis", "TN"], ["Houston", "TX"]] as const;

/** Invented name and address for the nth team deal. Same every time. */
export function teamIdentity(index: number) {
  const [city, state] = CITIES[index % CITIES.length]!;
  return {
    seller: SELLERS[index % SELLERS.length]!,
    address: `${1100 + index * 137} ${STREETS[index % STREETS.length]!}`,
    city,
    state,
  };
}
