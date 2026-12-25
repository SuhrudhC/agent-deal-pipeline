import type { Day } from "./calendar";
import type { FellApartReason, LiveStage, Stage } from "./stages";

export const CONTRACT_ITEMS = {
  earnest_money: "Earnest money",
  inspection_end: "Inspection period ends",
  title_clear: "Title clear",
  buyer_confirmed: "Investor buyer confirmed",
} as const;

export type ContractItemKind = keyof typeof CONTRACT_ITEMS;

export interface ContractItem {
  kind: ContractItemKind;
  due: Day;
  done: boolean;
}

export interface NextStep {
  what: string;
  due: Day;
  /** We are waiting on the seller until this date. Pauses the quiet clock. */
  waiting?: boolean;
}

/** The facts the rules need about a deal. Money is in whole dollars. */
export interface DealFacts {
  stage: Stage;
  createdOn: Day;
  stageSince: Day;
  /** Last day we actually spoke: we reached them, or they contacted us. */
  lastContactOn: Day | null;
  reopenedOn: Day | null;
  /** Every try, answered or not. */
  touchCount: number;
  lastTouchOn: Day | null;
  missedInARow: number;
  nextStep: NextStep | null;
  pushesSinceContact: number;
  /** Waiting is allowed once per contact. */
  waitedSinceContact: boolean;
  keepUntil: Day | null;
  askingPrice: number;
  offerPrice: number | null;
  agreedPrice: number | null;
  closingOn: Day | null;
  contractItems: ContractItem[];
  openQuestion: string | null;
  fellApart: { reason: FellApartReason; from: LiveStage; checkBackOn: Day | null } | null;
}
