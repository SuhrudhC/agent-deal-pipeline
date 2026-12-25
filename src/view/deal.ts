import type { DealRow } from "@/db/workspaces";
import { AGENTS, type AgentId } from "@/domain/agents";
import {
  attentionFor,
  isHandledToday,
  quietDays,
  quietLimit,
  type AttentionReason,
} from "@/domain/attention";
import type { Day } from "@/domain/calendar";
import type { DealFacts } from "@/domain/deal";
import { effectiveEvents, type Actor } from "@/domain/events";
import { isLive } from "@/domain/stages";
import { dealValue, type ValueBasis } from "@/domain/value";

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
  /** Null once a deal has ended. */
  silence: { days: number; limit: number; waiting: boolean } | null;
  value: { amount: number; basis: ValueBasis };
  /** Seq of the latest action this person could undo. */
  undoable: number | null;
}

export function viewDeal(row: DealRow, role: Actor, today: Day): DealView {
  const { facts } = row;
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
    reasons: attentionFor(facts, today),
    handledToday: isHandledToday(facts, today),
    silence: isLive(facts.stage)
      ? {
          days: quietDays(facts, today),
          limit: quietLimit(facts, facts.stage, today),
          waiting: facts.nextStep?.waiting === true && facts.nextStep.due >= today,
        }
      : null,
    value: dealValue(facts),
    undoable: canUndo ? latest.seq : null,
  };
}
