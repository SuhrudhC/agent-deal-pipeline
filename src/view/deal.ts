import type { DealRow } from "@/db/workspaces";
import { AGENTS, type AgentId } from "@/domain/agents";
import {
  attentionFor,
  isHandledToday,
  silenceOn,
  type AttentionReason,
  type Silence,
} from "@/domain/attention";
import { addWorkingDays, type Day } from "@/domain/calendar";
import type { DealFacts } from "@/domain/deal";
import { effectiveEvents, replay, type Actor, type DealEvent } from "@/domain/events";
import { isLive } from "@/domain/stages";
import { dealValue, type ValueBasis } from "@/domain/value";

/** How far the picture can look ahead, in working days. */
export const DAYS_AHEAD = 4;

/** Everything a screen needs to show one deal. Plain data, safe to send to the browser. */
export interface DealView {
  id: string;
  agent: AgentId;
  agentName: string;
  seller: string;
  phone: string;
  address: string;
  place: string;
  arvEstimate: number | null;
  repairEstimate: number | null;
  facts: DealFacts;
  version: number;
  reasons: AttentionReason[];
  handledToday: boolean;
  /** It needed him this morning, and he has dealt with that since. */
  clearedToday: boolean;
  /** Null once a deal has ended. */
  silence: Silence | null;
  /** The same, one working day further on each time, if nobody does anything. */
  outlook: Silence[];
  value: { amount: number; basis: ValueBasis };
  /** Seq of the latest action this person could undo. */
  undoable: number | null;
}

/** Whether this deal would still be on today's list if he had done nothing today. */
function neededHimBefore(events: readonly DealEvent[], today: Day): boolean {
  const before = events.filter((event) => event.on < today);
  if (before.length === 0 || before.length === events.length) return false;
  const facts = replay(before);
  return isLive(facts.stage) && attentionFor(facts, today).length > 0;
}

export function viewDeal(row: DealRow, role: Actor, today: Day): DealView {
  const { facts } = row;
  const { stage } = facts;
  const reasons = attentionFor(facts, today);
  const latest = effectiveEvents(row.events).at(-1);
  const canUndo = latest && latest.type !== "created" && latest.actor === role;
  return {
    id: row.id,
    agent: row.agent as AgentId,
    agentName: AGENTS[row.agent as AgentId],
    seller: row.seller,
    phone: row.phone,
    address: row.address,
    place: [row.city, row.state].filter(Boolean).join(", "),
    arvEstimate: row.arvEstimate,
    repairEstimate: row.repairEstimate,
    facts,
    version: row.version,
    reasons,
    handledToday: isHandledToday(facts, today),
    clearedToday: (reasons.length === 0 || !isLive(stage)) && neededHimBefore(row.events, today),
    silence: isLive(stage) ? silenceOn(facts, stage, today) : null,
    outlook: isLive(stage)
      ? Array.from({ length: DAYS_AHEAD }, (_, index) => silenceOn(facts, stage, addWorkingDays(today, index + 1)))
      : [],
    value: dealValue(facts),
    undoable: canUndo ? latest.seq : null,
  };
}
