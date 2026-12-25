import { redirect } from "next/navigation";
import type { DealRow } from "@/db/workspaces";
import { viewDeal, type DealView } from "@/view/deal";
import { DEMO_AGENT } from "@/domain/agents";
import { getDeals, getSession, type Session } from "./session";

export interface PageData extends Session {
  rows: DealRow[];
  /** Everyone's deals. */
  deals: DealView[];
  /** The deals this person works with: Daniel's own, or the whole team's for Priya. */
  mine: DealView[];
}

export async function getPageData(): Promise<PageData> {
  const session = await getSession();
  if (!session) redirect("/?expired=1");
  const rows = await getDeals(session.workspace.id);
  const deals = rows.map((row) => viewDeal(row, session.role, session.today));
  const mine = session.role === "agent" ? deals.filter((deal) => deal.agent === DEMO_AGENT) : deals;
  return { ...session, rows, deals, mine };
}
