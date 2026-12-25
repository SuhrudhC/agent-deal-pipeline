import { randomBytes, randomUUID } from "node:crypto";
import { asc, count, eq, inArray, lt } from "drizzle-orm";
import { addDays, centralDay, type Day } from "@/domain/calendar";
import { replay, type DealEvent } from "@/domain/events";
import { seedDeals } from "@/seed/deals";
import type { Db } from "./client";
import { dealEvents, deals, workspaces } from "./schema";

const IDLE_DAYS = 30;
const CLEANUP_BATCH = 10;
const MAX_WORKSPACES = 1500;

export type Workspace = typeof workspaces.$inferSelect;
export type DealRow = typeof deals.$inferSelect & { events: DealEvent[] };

/** Makes a visitor their own seeded copy of the demo. Null when the demo is full. */
export async function createWorkspace(db: Db, now: Date): Promise<Workspace | null> {
  await removeIdle(db, now);
  const [total] = await db.select({ value: count() }).from(workspaces);
  if ((total?.value ?? 0) >= MAX_WORKSPACES) return null;

  const today = centralDay(now);
  const workspace: Workspace = {
    id: randomUUID(),
    token: randomBytes(24).toString("base64url"),
    seededOn: today,
    lastSeenAt: now,
  };
  await db.transaction(async (tx) => {
    await tx.insert(workspaces).values(workspace);
    await insertSeed(tx, workspace.id, today);
  });
  return workspace;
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

async function removeIdle(db: Db, now: Date): Promise<void> {
  const cutoff = new Date(`${addDays(centralDay(now), -IDLE_DAYS)}T00:00:00Z`);
  const idle = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(lt(workspaces.lastSeenAt, cutoff))
    .limit(CLEANUP_BATCH);
  if (idle.length === 0) return;
  await db.delete(workspaces).where(inArray(workspaces.id, idle.map((row) => row.id)));
}
