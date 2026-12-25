export const LIVE_STAGES = [
  "lead",
  "evaluating",
  "offer_out",
  "negotiating",
  "under_contract",
] as const;

export type LiveStage = (typeof LIVE_STAGES)[number];
export type Stage = LiveStage | "closed" | "fell_apart";

export const STAGE_LABEL: Record<Stage, string> = {
  lead: "Lead",
  evaluating: "Evaluating",
  offer_out: "Offer out",
  negotiating: "Negotiating",
  under_contract: "Under contract",
  closed: "Closed",
  fell_apart: "Fell apart",
};

/**
 * Our judgment, not an industry standard. See docs/PLAN.md.
 * quietDays: Monday to Saturday days without reaching the seller.
 * stageDays: calendar days in the stage. Null means contract dates do that job.
 */
export const STAGE_LIMITS: Record<LiveStage, { quietDays: number; stageDays: number | null }> = {
  lead: { quietDays: 2, stageDays: 14 },
  evaluating: { quietDays: 3, stageDays: 7 },
  offer_out: { quietDays: 2, stageDays: 7 },
  negotiating: { quietDays: 2, stageDays: 10 },
  under_contract: { quietDays: 5, stageDays: null },
};

/** Under contract gets the shorter limit once closing is this close. */
export const FINAL_WEEK = { withinDays: 7, quietDays: 2 };

export const FELL_APART_REASONS = {
  price_gap: "Price gap",
  numbers: "Numbers didn't work",
  title: "Title, lien or heirs",
  condition: "Condition found at inspection",
  sold_elsewhere: "Sold to someone else",
  seller_changed_mind: "Seller changed their mind",
  buyer_backed_out: "Investor buyer backed out",
  stopped_answering: "Stopped answering",
  do_not_contact: "Asked us not to contact them",
  other: "Other",
} as const;

export type FellApartReason = keyof typeof FELL_APART_REASONS;

export function isLive(stage: Stage): stage is LiveStage {
  return stage !== "closed" && stage !== "fell_apart";
}

export function stageIndex(stage: LiveStage): number {
  return LIVE_STAGES.indexOf(stage);
}
