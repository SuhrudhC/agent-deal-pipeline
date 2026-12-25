import { randomBytes, randomUUID } from "node:crypto";
import { and, asc, count, eq, inArray, lt, sql, sum } from "drizzle-orm";
import type { AgentId } from "@/domain/agents";
import { addDays, centralDay, type Day } from "@/domain/calendar";
import { replay, type DealEvent } from "@/domain/events";
import { seedDeals } from "@/seed/deals";
import type { Db } from "./client";
import { dealEvents, deals, workspaces } from "./schema";

const IDLE_DAYS = 30;
/** A copy someone opened this recently is never removed, however full the demo is. */
const PROTECTED_DAYS = 2;
const CLEANUP_BATCH = 10;
const MAX_WORKSPACES = 1500;

export type Workspace = typeof workspaces.$inferSelect;
export type DealRow = typeof deals.$inferSelect & { events: DealEvent[] };

/** Makes a visitor their own seeded copy of the demo. Returns null when every copy is in use. */
export async function createWorkspace(db: Db, now: Date): Promise<Workspace | null> {
  if (!(await makeRoom(db, now))) return null;

  const today = centralDay(now);
  const workspace = {
    id: randomUUID(),
    token: randomBytes(24).toString("base64url"),
    seededOn: today,
    lastSeenAt: now,
  };
  const saved = await db.transaction(async (tx) => {
    const [row] = await tx.insert(workspaces).values(workspace).returning();
    await insertSeed(tx, workspace.id, today);
    return row!;
  });
  return saved;
}

/** Puts the demo back to its starting state, dated from today. */
export async function resetWorkspace(db: Db, workspaceId: string, today: Day): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(deals).where(eq(deals.workspaceId, workspaceId));
    await insertSeed(tx, workspaceId, today);
    await tx.update(workspaces).set({ seededOn: today }).where(eq(workspaces.id, workspaceId));
  });
}

export async function findWorkspace(db: Db, token: string): Promise<Workspace | null> {
  const [found] = await db.select().from(workspaces).where(eq(workspaces.token, token));
  return found ?? null;
}

/** Marks a workspace as in use, at most once a day. */
export async function touchWorkspace(db: Db, workspace: Workspace, now: Date): Promise<void> {
  if (centralDay(workspace.lastSeenAt) === centralDay(now)) return;
  await db.update(workspaces).set({ lastSeenAt: now }).where(eq(workspaces.id, workspace.id));
}

export async function loadDeals(db: Db, workspaceId: string): Promise<DealRow[]> {
  const [rows, history] = await Promise.all([
    db.select().from(deals).where(eq(deals.workspaceId, workspaceId)).orderBy(asc(deals.id)),
    db
      .select({ dealId: dealEvents.dealId, event: dealEvents.event })
      .from(dealEvents)
      .where(eq(dealEvents.workspaceId, workspaceId))
      .orderBy(asc(dealEvents.dealId), asc(dealEvents.seq)),
  ]);
  const byDeal = Map.groupBy(history, (row) => row.dealId);
  return rows.map((row) => ({
    ...row,
    events: (byDeal.get(row.id) ?? []).map((entry) => entry.event),
  }));
}

const MAX_DEALS = 150;

/** Adds a lead that somebody still has to call. Returns null when the workspace is full. */
export async function addLead(
  db: Db,
  lead: {
    workspaceId: string;
    agent: AgentId;
    seller: string;
    phone: string;
    address: string;
    askingPrice: number;
    actionId: string;
    today: Day;
  },
): Promise<string | null> {
  const { workspaceId, askingPrice, actionId, today, ...person } = lead;
  const id = `N-${actionId}`;
  const created: DealEvent = {
    type: "created",
    seq: 1,
    on: today,
    actor: "agent",
    askingPrice,
    nextStep: { what: "First call", due: today },
  };
  return db.transaction(async (tx) => {
    const [saved] = await tx
      .select({ id: deals.id })
      .from(deals)
      .where(and(eq(deals.workspaceId, workspaceId), eq(deals.id, id)));
    if (saved) return id;
    const [total] = await tx
      .select({ value: count() })
      .from(deals)
      .where(eq(deals.workspaceId, workspaceId));
    if ((total?.value ?? 0) >= MAX_DEALS) return null;
    const row = { ...person, workspaceId, id, city: "", state: "", facts: replay([created]), version: 1 };
    const added = await tx.insert(deals).values(row).onConflictDoNothing().returning({ id: deals.id });
    if (added.length > 0) {
      await tx.insert(dealEvents).values({ workspaceId, dealId: id, seq: 1, event: created, actionId });
    }
    return id;
  });
}

const DRAFTS_PER_WORKSPACE = 20;
const DRAFTS_PER_DAY = 500;

/** Counts one AI draft against today's limits. False when either limit is used up. */
export async function claimDraft(db: Db, workspaceId: string, today: Day): Promise<boolean> {
  const [used] = await db
    .select({ value: sum(workspaces.draftCount) })
    .from(workspaces)
    .where(eq(workspaces.draftsOn, today));
  if (Number(used?.value ?? 0) >= DRAFTS_PER_DAY) return false;
  const isToday = sql`${workspaces.draftsOn} = ${today}`;
  const claimed = await db
    .update(workspaces)
    .set({
      draftsOn: today,
      draftCount: sql`case when ${isToday} then ${workspaces.draftCount} + 1 else 1 end`,
    })
    .where(
      and(
        eq(workspaces.id, workspaceId),
        sql`(${workspaces.draftsOn} is distinct from ${today} or ${workspaces.draftCount} < ${DRAFTS_PER_WORKSPACE})`,
      ),
    )
    .returning({ id: workspaces.id });
  return claimed.length > 0;
}

async function insertSeed(db: Db, workspaceId: string, today: Day): Promise<void> {
  const seeded = seedDeals(today);
  await db.insert(deals).values(
    seeded.map(({ events, ...deal }) => ({
      ...deal,
      workspaceId,
      facts: replay(events),
      version: events.length,
    })),
  );
  await db.insert(dealEvents).values(
    seeded.flatMap(({ id, events }) =>
      events.map((event) => ({
        workspaceId,
        dealId: id,
        seq: event.seq,
        event,
        actionId: `seed-${id}-${event.seq}`,
      })),
    ),
  );
}

/** Drops a few idle workspaces, sooner if the demo is full. False when nothing can be spared. */
async function makeRoom(db: Db, now: Date): Promise<boolean> {
  const [total] = await db.select({ value: count() }).from(workspaces);
  const full = (total?.value ?? 0) >= MAX_WORKSPACES;
  const kept = full ? PROTECTED_DAYS : IDLE_DAYS;
  const cutoff = new Date(`${addDays(centralDay(now), -kept)}T00:00:00Z`);
  const spare = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(lt(workspaces.lastSeenAt, cutoff))
    .orderBy(asc(workspaces.lastSeenAt))
    .limit(CLEANUP_BATCH);
  if (spare.length === 0) return !full;
  await db.delete(workspaces).where(inArray(workspaces.id, spare.map((row) => row.id)));
  return true;
}
