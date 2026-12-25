import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { openLocalDb } from "@/db/local";
import { recordAction, type RecordRequest } from "@/db/record";
import { dealEvents, deals, workspaces } from "@/db/schema";
import { replay, type DealEvent } from "@/domain/events";

const TODAY = "2026-12-28";
const created: DealEvent = {
  type: "created",
  seq: 1,
  on: TODAY,
  actor: "agent",
  askingPrice: 200_000,
  nextStep: { what: "First call", due: TODAY },
};

let db: Db;

beforeEach(async () => {
  db = await openLocalDb();
  for (const id of ["mine", "theirs"]) {
    await db.insert(workspaces).values({ id, token: `token-${id}`, seededOn: TODAY });
  }
  await db.insert(deals).values({
    workspaceId: "mine",
    id: "d1",
    agent: "daniel",
    seller: "Test Seller",
    phone: "555-0100",
    address: "1 Test St",
    city: "Dallas",
    state: "TX",
    facts: replay([created]),
    version: 1,
  });
  await db.insert(dealEvents).values({
    workspaceId: "mine",
    dealId: "d1",
    seq: 1,
    event: created,
    actionId: "seed",
  });
});

const call = (over: Partial<RecordRequest> = {}): RecordRequest => ({
  workspaceId: "mine",
  dealId: "d1",
  actionId: "tap-1",
  version: 1,
  actor: "agent",
  today: TODAY,
  action: {
    type: "touched",
    channel: "call",
    outcome: "reached",
    nextStep: { what: "Walkthrough", due: "2026-12-30" },
  },
  ...over,
});

const history = () => db.select().from(dealEvents).where(eq(dealEvents.dealId, "d1"));

describe("recording an action", () => {
  it("saves the event and the new state together", async () => {
    const result = await recordAction(db, call());
    expect(result).toMatchObject({ status: "saved", version: 2 });
    const [row] = await db.select().from(deals);
    const events = (await history()).map((entry) => entry.event);
    expect(row?.facts.lastContactOn).toBe(TODAY);
    expect(row?.facts).toEqual(replay(events));
  });

  it("writes once when the same tap is sent twice", async () => {
    const results = await Promise.all([recordAction(db, call()), recordAction(db, call())]);
    expect(results.map((result) => result.status)).toEqual(["saved", "saved"]);
    expect(await history()).toHaveLength(2);
  });

  it("refuses a form that was open before someone else changed the deal", async () => {
    await recordAction(db, call());
    expect(await recordAction(db, call({ actionId: "tap-2" }))).toEqual({ status: "stale" });
    expect(await history()).toHaveLength(2);
  });

  it("still accepts a note from an older screen", async () => {
    await recordAction(db, call());
    const note = call({ actionId: "tap-2", action: { type: "noted", text: "Has a dog" } });
    expect(await recordAction(db, note)).toMatchObject({ status: "saved", version: 3 });
  });

  it("cannot reach a deal in another visitor's workspace", async () => {
    expect(await recordAction(db, call({ workspaceId: "theirs" }))).toEqual({
      status: "not_found",
    });
  });

  it("saves nothing when the rules refuse", async () => {
    const early = call({ action: { type: "moved", to: "closed", funded: true } });
    expect(await recordAction(db, early)).toMatchObject({ status: "refused" });
    expect(await history()).toHaveLength(1);
  });

  it("puts everything back on undo and keeps both events", async () => {
    const [before] = await db.select().from(deals);
    await recordAction(db, call());
    const undo = call({ actionId: "tap-2", version: 2, action: { type: "undone", target: 2 } });
    await recordAction(db, undo);
    const [after] = await db.select().from(deals);
    expect(after?.facts).toEqual(before?.facts);
    expect(await history()).toHaveLength(3);
  });
});
