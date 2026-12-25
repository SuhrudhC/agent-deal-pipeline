import { and, asc, eq } from "drizzle-orm";
import { actionProblems, type Problems } from "@/domain/actions";
import type { AgentId } from "@/domain/agents";
import type { Day } from "@/domain/calendar";
import type { DealFacts } from "@/domain/deal";
import { replay, type Actor, type DealAction, type DealEvent } from "@/domain/events";
import type { Db } from "./client";
import { dealEvents, deals } from "./schema";

export interface RecordRequest {
  workspaceId: string;
  dealId: string;
  /** Unique per tap. Sending the same one twice changes nothing the second time. */
  actionId: string;
  /** The version the person was looking at. */
  version: number;
  action: DealAction;
  actor: Actor;
  /** Set when the person may only change their own deals. */
  ownedBy?: AgentId;
  today: Day;
}

export type RecordResult =
  | { status: "saved"; facts: DealFacts; version: number }
  | { status: "refused"; problems: Problems }
  | { status: "stale" }
  | { status: "not_found" };

/** Far more than a real deal needs. Stops one visitor from filling the database. */
const MAX_HISTORY = 300;

/** The only way a deal changes: lock it, check the rules, append the event, update the row. */
export function recordAction(db: Db, request: RecordRequest): Promise<RecordResult> {
  const { workspaceId, dealId, actionId, action, actor, today } = request;
  const thisDeal = and(
    eq(deals.workspaceId, workspaceId),
    eq(deals.id, dealId),
    request.ownedBy ? eq(deals.agent, request.ownedBy) : undefined,
  );

  return db.transaction(async (tx): Promise<RecordResult> => {
    const [deal] = await tx.select().from(deals).where(thisDeal).for("update");
    if (!deal) return { status: "not_found" };

    const history = await tx
      .select({ event: dealEvents.event, actionId: dealEvents.actionId })
      .from(dealEvents)
      .where(and(eq(dealEvents.workspaceId, workspaceId), eq(dealEvents.dealId, dealId)))
      .orderBy(asc(dealEvents.seq));

    if (history.some((row) => row.actionId === actionId)) {
      return { status: "saved", facts: deal.facts, version: deal.version };
    }
    // A note cannot conflict with anything, so it is never refused for being late.
    if (request.version !== deal.version && action.type !== "noted") return { status: "stale" };

    if (history.length >= MAX_HISTORY) {
      return { status: "refused", problems: { form: "This deal's history is full. Reset the demo to go on." } };
    }

    const events = history.map((row) => row.event);
    const problems = actionProblems(events, action, actor, today);
    if (Object.keys(problems).length > 0) return { status: "refused", problems };

    const version = deal.version + 1;
    const event: DealEvent = { ...action, seq: version, on: today, actor };
    const facts = replay([...events, event]);
    await tx.insert(dealEvents).values({ workspaceId, dealId, seq: version, event, actionId });
    await tx.update(deals).set({ facts, version }).where(thisDeal);
    return { status: "saved", facts, version };
  });
}
