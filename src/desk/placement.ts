import { LIVE_STAGES, stageIndex, type LiveStage } from "@/domain/stages";

/**
 * Where a deal sits. Position is data: across is the stage, down is the share of its
 * silence limit used up. The 3D scene and the flat drawing both read from here.
 */
export interface MatDeal {
  id: string;
  stage: LiveStage;
  /** Working days of silence so far, and how many this deal is allowed. */
  days: number;
  limit: number;
}

export interface Placed {
  id: string;
  x: number;
  z: number;
  /** 0 sits on the mat. Higher sits on top of a neighbour. */
  level: number;
  /** Share of the silence limit used, capped where the table ends. */
  used: number;
}

/** Measurements in scene units. The mat's near edge is exactly 100% of the limit. */
export const TABLE = {
  laneWidth: 2,
  zeroAt: -3.85,
  perLimit: 4.5,
  blockWidth: 0.6,
  blockDepth: 0.68,
  blockHeight: 0.24,
} as const;

/** The mat lies slightly askew, as anything on a real desk does. */
export const MAT_TURN = 0.055;

/** The mat is larger than its lanes, so tools can lie on it without covering a deal. */
export const MAT = { left: -6.6, right: 8.2, top: -7.4, thickness: 0.1 } as const;

export const MAX_USED = 2;
export const limitEdge = TABLE.zeroAt + TABLE.perLimit;
export const tableEdge = TABLE.zeroAt + TABLE.perLimit * MAX_USED;

const GAP = 0.05;
const SLOTS = [0, -1, 1].map((step) => step * (TABLE.blockWidth + GAP));

export const laneCentre = (index: number) =>
  (index - (LIVE_STAGES.length - 1) / 2) * TABLE.laneWidth;

export const depthOf = (used: number) => TABLE.zeroAt + used * TABLE.perLimit;

export function silenceUsed({ days, limit }: Pick<MatDeal, "days" | "limit">): number {
  return Math.min(days / limit, MAX_USED);
}

/** Deals that would overlap move sideways, then stack. They never move up or down the ruler. */
export function placeDeals(deals: readonly MatDeal[]): Placed[] {
  const sorted = deals.toSorted((a, b) => silenceUsed(a) - silenceUsed(b) || a.id.localeCompare(b.id));
  const placed: (Placed & { lane: number; slot: number })[] = [];
  for (const deal of sorted) {
    const lane = stageIndex(deal.stage);
    const used = silenceUsed(deal);
    const z = depthOf(used);
    const near = placed.filter((other) => other.lane === lane && Math.abs(other.z - z) < TABLE.blockDepth + GAP);
    let level = 0;
    let slot = -1;
    while (slot === -1) {
      slot = SLOTS.findIndex((_, index) => !near.some((o) => o.slot === index && o.level === level));
      if (slot === -1) level += 1;
    }
    placed.push({ id: deal.id, x: laneCentre(lane) + SLOTS[slot]!, z, level, used, lane, slot });
  }
  return placed.map(({ id, x, z, level, used }) => ({ id, x, z, level, used }));
}
