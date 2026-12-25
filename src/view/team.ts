import type { DealRow } from "@/db/workspaces";
import { AGENTS, type AgentId } from "@/domain/agents";
import type { Day } from "@/domain/calendar";
import {
  addMoney,
  ignoredReasons,
  summariseStages,
  weekChanges,
  type Money,
  type StageSummary,
  type WeekChanges,
} from "@/domain/metrics";
import { STAGE_LABEL, isLive } from "@/domain/stages";
import type { DealView } from "./deal";
import { plural, roughDollars } from "./format";

export interface AgentLoad {
  id: AgentId;
  name: string;
  live: number;
  needAttention: number;
}

export interface TeamView {
  headline: string;
  jam: StageSummary | null;
  stages: StageSummary[];
  money: Money;
  changes: WeekChanges;
  ignored: DealView[];
  agents: AgentLoad[];
}

export function teamView(rows: readonly DealRow[], deals: readonly DealView[], today: Day): TeamView {
  const histories = rows.map((row) => row.events);
  const live = deals.filter((deal) => isLive(deal.facts.stage));
  const flagged = live.filter((deal) => deal.reasons.length > 0);
  const stages = summariseStages(histories, today);
  const worst = stages.toSorted((a, b) => b.stuck - a.stuck || b.needAttention - a.needAttention)[0];
  const jam = worst && worst.stuck > 0 ? worst : null;
  const ignoredIds = new Set(
    rows.filter((row) => ignoredReasons(row.events, today).length > 0).map((row) => row.id),
  );
  return {
    headline: jam ? `The jam is at ${STAGE_LABEL[jam.stage]}.` : "Nothing is jammed.",
    jam,
    stages,
    money: addMoney(live.map((deal) => deal.facts)),
    changes: weekChanges(histories, today),
    ignored: deals.filter((deal) => ignoredIds.has(deal.id)),
    agents: (Object.keys(AGENTS) as AgentId[]).map((id) => ({
      id,
      name: AGENTS[id],
      live: live.filter((deal) => deal.agent === id).length,
      needAttention: flagged.filter((deal) => deal.agent === id).length,
    })),
  };
}

/** "$241K signed, $1.2M offered". Leaves out what is zero, and never adds them together. */
export function moneyWords(money: Money): string {
  const parts = (["signed", "offered", "asking"] as const)
    .filter((basis) => money[basis] > 0)
    .map((basis) => `${roughDollars(money[basis])} ${basis}`);
  return parts.length === 0 ? "None" : parts.join(", ");
}

export function weekWords({ newLeads, advanced, closed, fellApart }: WeekChanges): string {
  return `${plural(newLeads, "new lead")}, ${advanced} moved forward, ${closed} closed, ${fellApart} fell apart.`;
}
