import {
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import type { DealFacts } from "@/domain/deal";
import type { DealEvent } from "@/domain/events";

/** One visitor's private copy of the demo. */
export const workspaces = pgTable(
  "workspaces",
  {
    id: text("id").primaryKey(),
    /** The secret in the cookie and the share link. */
    token: text("token").notNull().unique(),
    seededOn: date("seeded_on", { mode: "string" }).notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    /** AI drafts asked for on `draftsOn`. Keeps a public page from running up a bill. */
    draftsOn: date("drafts_on", { mode: "string" }),
    draftCount: integer("draft_count").notNull().default(0),
  },
  (table) => [index("workspaces_last_seen").on(table.lastSeenAt)],
);

export const deals = pgTable(
  "deals",
  {
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    id: text("id").notNull(),
    agent: text("agent").notNull(),
    seller: text("seller").notNull(),
    phone: text("phone").notNull(),
    address: text("address").notNull(),
    city: text("city").notNull(),
    state: text("state").notNull(),
    /** Link to the challenge's seed data. Null for leads Daniel adds. */
    propertyId: text("property_id"),
    arvEstimate: integer("arv_estimate"),
    repairEstimate: integer("repair_estimate"),
    /** Current state: the replay of this deal's events, written in the same transaction. */
    facts: jsonb("facts").$type<DealFacts>().notNull(),
    /** Seq of the latest event. A form sent from an older version is refused. */
    version: integer("version").notNull(),
  },
  (table) => [primaryKey({ columns: [table.workspaceId, table.id] })],
);

/** Append-only. Nothing in the app updates or deletes a row here. */
export const dealEvents = pgTable(
  "deal_events",
  {
    workspaceId: text("workspace_id").notNull(),
    dealId: text("deal_id").notNull(),
    seq: integer("seq").notNull(),
    event: jsonb("event").$type<DealEvent>().notNull(),
    /** Made by the browser for each tap, so a repeated send is recognised. */
    actionId: text("action_id").notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.workspaceId, table.dealId, table.seq] }),
    unique("deal_events_action").on(table.workspaceId, table.actionId),
    foreignKey({
      columns: [table.workspaceId, table.dealId],
      foreignColumns: [deals.workspaceId, deals.id],
    }).onDelete("cascade"),
  ],
);
