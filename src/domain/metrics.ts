import { attentionFor, type AttentionReason } from "./attention";
import { addDays, daysBetween, type Day } from "./calendar";
import type { DealFacts } from "./deal";
import { effectiveEvents, replay, type DealEvent } from "./events";
import { LIVE_STAGES, isLive, stageIndex, type LiveStage } from "./stages";
import { dealValue, type ValueBasis } from "./value";

/** One stretch of time a deal spent in a stage. */
export interface StageVisit {
  stage: LiveStage;
  from: Day;
  to: Day | null;
  /** Closing counts as advancing. Null while the deal is still here. */
  exit: "advanced" | "back" | "fell_apart" | null;
}

export function stageVisits(events: readonly DealEvent[]): StageVisit[] {
  const visits: StageVisit[] = [];
  let open: StageVisit | null = null;
  for (const event of effectiveEvents(events)) {
    if (event.type === "created") open = { stage: "lead", from: event.on, to: null, exit: null };
    if (event.type !== "moved") continue;
    if (open) visits.push({ ...open, to: event.on, exit: exitOf(open.stage, event.to) });
    open = isLive(event.to) ? { stage: event.to, from: event.on, to: null, exit: null } : null;
  }
  return open ? [...visits, open] : visits;
}

function exitOf(from: LiveStage, to: DealFacts["stage"]): StageVisit["exit"] {
  if (to === "fell_apart") return "fell_apart";
  if (to === "closed") return "advanced";
  return stageIndex(to) > stageIndex(from) ? "advanced" : "back";
}

export type Money = Record<ValueBasis, number>;

export interface StageSummary {
  stage: LiveStage;
  count: number;
  value: Money;
  needAttention: number;
  stuck: number;
  /** Of deals that advanced or fell apart from here, the share that advanced. */
  conversion: { rate: number | null; advanced: number; decided: number };
  /** Over finished stays only. */
  averageDays: { days: number | null; stays: number };
}

const noMoney = (): Money => ({ signed: 0, offered: 0, asking: 0 });

export function addMoney(deals: readonly DealFacts[]): Money {
  return deals.reduce((total, deal) => {
    const { amount, basis } = dealValue(deal);
    return { ...total, [basis]: total[basis] + amount };
  }, noMoney());
}

export function summariseStages(
  histories: readonly (readonly DealEvent[])[],
  today: Day,
): StageSummary[] {
  const deals = histories.map(replay);
  const visits = histories.flatMap(stageVisits);
  return LIVE_STAGES.map((stage) => {
    const here = deals.filter((deal) => deal.stage === stage);
    const reasons = here.map((deal) => attentionFor(deal, today));
    const stays = visits.filter((visit) => visit.stage === stage);
    const advanced = stays.filter((visit) => visit.exit === "advanced").length;
    const decided = advanced + stays.filter((visit) => visit.exit === "fell_apart").length;
    const lengths = stays.flatMap((visit) => (visit.to ? [daysBetween(visit.from, visit.to)] : []));
    return {
      stage,
      count: here.length,
      value: addMoney(here),
      needAttention: reasons.filter((list) => list.length > 0).length,
      stuck: reasons.filter((list) => list.some((reason) => reason.kind === "stuck")).length,
      conversion: { rate: decided === 0 ? null : advanced / decided, advanced, decided },
      averageDays: {
        days: lengths.length === 0 ? null : sum(lengths) / lengths.length,
        stays: lengths.length,
      },
    };
  });
}

const sum = (numbers: readonly number[]) => numbers.reduce((total, value) => total + value, 0);

const IGNORED_DAYS = 3;

/** Flagged three days ago, still flagged, and the agent has done nothing since. */
export function ignoredReasons(events: readonly DealEvent[], today: Day): AttentionReason[] {
  const then = addDays(today, -IGNORED_DAYS);
  const before = events.filter((event) => event.on <= then);
  if (before.length === 0) return [];
  const actedSince = effectiveEvents(events).some((e) => e.on > then && e.actor === "agent");
  if (actedSince || attentionFor(replay(before), then).length === 0) return [];
  return attentionFor(replay(events), today);
}

export interface WeekChanges {
  newLeads: number;
  advanced: number;
  closed: number;
  fellApart: number;
}

/** What happened in the last seven days, today included. */
export function weekChanges(histories: readonly (readonly DealEvent[])[], today: Day): WeekChanges {
  const since = addDays(today, -6);
  const recent = histories.flatMap((events) => effectiveEvents(events).filter((e) => e.on >= since));
  const exits = histories.flatMap(stageVisits).filter((visit) => visit.to !== null && visit.to >= since);
  const closed = recent.filter((event) => event.type === "moved" && event.to === "closed").length;
  return {
    newLeads: recent.filter((event) => event.type === "created").length,
    closed,
    advanced: exits.filter((visit) => visit.exit === "advanced").length - closed,
    fellApart: exits.filter((visit) => visit.exit === "fell_apart").length,
  };
}
