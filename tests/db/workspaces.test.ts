import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { openLocalDb } from "@/db/local";
import { recordAction } from "@/db/record";
import { deals, workspaces } from "@/db/schema";
import { createWorkspace, findWorkspace, loadDeals, resetWorkspace } from "@/db/workspaces";
import { replay } from "@/domain/events";

const NOW = new Date("2026-12-28T15:00:00Z");
const TODAY = "2026-12-28";
let db: Db;
beforeAll(async () => {
  db = await openLocalDb();
});

describe("a visitor's workspace", () => {
  it("starts with every deal, each row equal to its replayed history", async () => {
    const workspace = (await createWorkspace(db, NOW))!;
    const loaded = await loadDeals(db, workspace.id);
    expect(loaded.length).toBe(61);
    for (const deal of loaded) expect(deal.facts).toEqual(replay(deal.events));
    const size = await db.execute(sql`select pg_total_relation_size('deals') + pg_total_relation_size('deal_events') as bytes`);
    console.info("bytes for one workspace", JSON.stringify((size as { rows: unknown[] }).rows));
  });

  it("is separate from everyone else's, and reset only touches its own", async () => {
    const mine = (await createWorkspace(db, NOW))!;
    const theirs = (await createWorkspace(db, NOW))!;
    const change = { dealId: "P001", version: 7, actor: "agent", today: TODAY, action: { type: "noted", text: "Hi" } } as const;
    await recordAction(db, { ...change, workspaceId: mine.id, actionId: "a" });
    await recordAction(db, { ...change, workspaceId: theirs.id, actionId: "a" });
    await resetWorkspace(db, mine.id, TODAY);
    const versionOf = async (id: string) =>
      (await db.select().from(deals).where(eq(deals.workspaceId, id))).find((d) => d.id === "P001")!.version;
    expect(await versionOf(theirs.id)).toBe((await versionOf(mine.id)) + 1);
  });

  it("is found only by its exact token", async () => {
    const workspace = (await createWorkspace(db, NOW))!;
    expect((await findWorkspace(db, workspace.token))?.id).toBe(workspace.id);
    expect(await findWorkspace(db, workspace.id)).toBeNull();
  });

  it("is cleaned up after 30 idle days", async () => {
    const old = (await createWorkspace(db, new Date("2026-11-01T15:00:00Z")))!;
    await createWorkspace(db, NOW);
    expect(await db.select().from(workspaces).where(eq(workspaces.id, old.id))).toEqual([]);
    expect(await db.select().from(deals).where(eq(deals.workspaceId, old.id))).toEqual([]);
  });
});
