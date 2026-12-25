import type { Silence } from "@/domain/attention";
import { LIVE_STAGES, stageIndex, type LiveStage } from "@/domain/stages";

/**
 * Where a deal sits. Position is data: the strip is its stage, and how far it has slid is the share
 * of its silence limit used up. The 3D scene and the flat drawing both read from here.
 */
export interface SceneDeal extends Silence {
  id: string;
  stage: LiveStage;
}

export interface Placed {
  id: string;
  lane: number;
  /** Across the strip. 0 is the middle of strip three. */
  x: number;
  /** Along the strip, from the crest down. */
  s: number;
  /** 0 sits on the strip. Higher sits on top of a neighbour. */
  level: number;
  /** Share of the silence limit used, capped where the strip ends. */
  used: number;
}

/** Measurements in scene units. */
export const STRIP = {
  /** From the middle of one strip to the middle of the next. */
  pitch: 2,
  width: 1.84,
  thickness: 0.14,
  /** The strip starts far behind the crest and ends just past twice the limit. */
  start: -9.4,
  end: 8.6,
  zeroAt: 0.55,
  perLimit: 3.6,
  houseWidth: 0.52,
  houseDepth: 0.6,
  houseHeight: 0.22,
} as const;

export const MAX_USED = 2;

const GAP = 0.04;
const SLOTS = [0, -1, 1].map((step) => step * (STRIP.houseWidth + GAP));

export const laneCentre = (index: number) => (index - (LIVE_STAGES.length - 1) / 2) * STRIP.pitch;

export const slideOf = (used: number) => STRIP.zeroAt + used * STRIP.perLimit;

/** A deal whose seller asked for time rests at the top. */
export function silenceUsed({ days, limit }: Silence): number {
  return limit === null ? 0 : Math.min(days / limit, MAX_USED);
}

/** Deals that would overlap move sideways, then stack. They never move along the strip. */
export function placeDeals(deals: readonly SceneDeal[]): Placed[] {
  const sorted = deals.toSorted((a, b) => silenceUsed(a) - silenceUsed(b) || a.id.localeCompare(b.id));
  const placed: (Placed & { slot: number })[] = [];
  for (const deal of sorted) {
    const lane = stageIndex(deal.stage);
    const used = silenceUsed(deal);
    const s = slideOf(used);
    const near = placed.filter((other) => other.lane === lane && Math.abs(other.s - s) < STRIP.houseDepth + GAP);
    let level = 0;
    let slot = -1;
    while (slot === -1) {
      slot = SLOTS.findIndex((_, index) => !near.some((o) => o.slot === index && o.level === level));
      if (slot === -1) level += 1;
    }
    placed.push({ id: deal.id, lane, x: laneCentre(lane) + SLOTS[slot]!, s, level, used, slot });
  }
  return placed.map(({ slot: _, ...entry }) => entry);
}
