import type { DealFacts } from "./deal";

export type ValueBasis = "signed" | "offered" | "asking";

/** What a deal is worth today, and how firm that number is. A seller's counter never counts. */
export function dealValue(deal: DealFacts): { amount: number; basis: ValueBasis } {
  const signed = deal.stage === "under_contract" || deal.stage === "closed";
  if (signed && deal.agreedPrice !== null) return { amount: deal.agreedPrice, basis: "signed" };
  if (deal.offerPrice !== null) return { amount: deal.offerPrice, basis: "offered" };
  return { amount: deal.askingPrice, basis: "asking" };
}
