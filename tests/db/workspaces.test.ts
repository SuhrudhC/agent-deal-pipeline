import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { openLocalDb } from "@/db/local";
import { recordAction } from "@/db/record";
import { deals, workspaces } from "@/db/schema";
import {
  addLead,
  claimDraft,
  createWorkspace as create,
  findWorkspace,
  loadDeals,
  resetWorkspace,
} from "@/db/workspaces";
import { replay } from "@/domain/events";

const NOW = new Date("2026-12-28T15:00:00Z");
const TODAY = "2026-12-28";
let db: Db;
const createWorkspace = async (into: Db, now: Date) => (await create(into, now))!;
beforeAll(async () => {
  db = await openLocalDb();
});

describe("a visitor's workspace", () => {
  it("starts with every deal, each row equal to its replayed history", async () => {
    const workspace = await createWorkspace(db, NOW);
    const loaded = await loadDeals(db, workspace.id);
    expect(loaded.length).toBe(61);
    for (const deal of loaded) expect(deal.facts).toEqual(replay(deal.events));
    const size = await db.execute(sql`select pg_total_relation_size('deals') + pg_total_relation_size('deal_events') as bytes`);
    console.info("bytes for one workspace", JSON.stringify((size as { rows: unknown[] }).rows));
  });

  it("is separate from everyone else's, and reset only touches its own", async () => {
    const mine = await createWorkspace(db, NOW);
    const theirs = await createWorkspace(db, NOW);
    const change = { dealId: "P001", version: 7, actor: "agent", today: TODAY, action: { type: "noted", text: "Hi" } } as const;
    await recordAction(db, { ...change, workspaceId: mine.id, actionId: "a" });
    await recordAction(db, { ...change, workspaceId: theirs.id, actionId: "a" });
    await resetWorkspace(db, mine.id, TODAY);
    const versionOf = async (id: string) =>
      (await db.select().from(deals).where(eq(deals.workspaceId, id))).find((d) => d.id === "P001")!.version;
    expect(await versionOf(theirs.id)).toBe((await versionOf(mine.id)) + 1);
  });

  it("is found only by its exact token", async () => {
    const workspace = await createWorkspace(db, NOW);
    expect((await findWorkspace(db, workspace.token))?.id).toBe(workspace.id);
    expect(await findWorkspace(db, workspace.id)).toBeNull();
  });

  it("is cleaned up after 30 idle days", async () => {
    const old = await createWorkspace(db, new Date("2026-11-01T15:00:00Z"));
    await createWorkspace(db, NOW);
    expect(await db.select().from(workspaces).where(eq(workspaces.id, old.id))).toEqual([]);
    expect(await db.select().from(deals).where(eq(deals.workspaceId, old.id))).toEqual([]);
  });
});

describe("limits on a public demo", () => {
  it("when full, removes copies nobody opened lately, and turns people away before removing a live one", async () => {
    const crowded = await openLocalDb();
    const copies = (count: number, name: string, lastSeenAt: Date) =>
      crowded.insert(workspaces).values(
        Array.from({ length: count }, (_, n) => ({ id: `${name}${n}`, token: `${name}${n}`, seededOn: TODAY, lastSeenAt })),
      );
    await copies(1499, "live", NOW);
    await copies(1, "last-week", new Date("2026-12-21T15:00:00Z"));
    expect(await create(crowded, NOW)).not.toBeNull();
    expect(await create(crowded, NOW)).toBeNull();
    expect((await crowded.select().from(workspaces)).filter(({ id }) => id.startsWith("live"))).toHaveLength(1499);
  });

  it("adds a lead once even if the form is sent twice", async () => {
    const { id: workspaceId } = await createWorkspace(db, NOW);
    const lead = { workspaceId, agent: "daniel", seller: "New Person", phone: "555-0199", address: "9 New St", askingPrice: 0, actionId: "lead-1", today: TODAY } as const;
    await addLead(db, lead);
    await addLead(db, lead);
    const added = (await loadDeals(db, workspaceId)).filter((deal) => deal.seller === "New Person");
    expect(added).toHaveLength(1);
    expect(added[0]?.facts).toEqual(replay(added[0]!.events));
  });

  it("recognises a lead it already saved, even when the copy is now full", async () => {
    const { id: workspaceId } = await createWorkspace(db, NOW);
    const lead = { workspaceId, agent: "daniel", seller: "S", phone: "555-0199", address: "9 New St", askingPrice: 0, today: TODAY } as const;
    for (let count = 61; count < 150; count++) await addLead(db, { ...lead, actionId: `lead-${count}` });
    expect(await addLead(db, { ...lead, actionId: "one-too-many" })).toBeNull();
    expect(await addLead(db, { ...lead, actionId: "lead-149" })).toBe("N-lead-149");
  });

  it("stops AI drafts at the daily limit and starts again the next day", async () => {
    const { id } = await createWorkspace(db, NOW);
    for (let used = 0; used < 20; used++) expect(await claimDraft(db, id, TODAY)).toBe(true);
    expect(await claimDraft(db, id, TODAY)).toBe(false);
    expect(await claimDraft(db, id, "2026-12-29")).toBe(true);
  });
});
