CREATE TABLE "deal_events" (
	"workspace_id" text NOT NULL,
	"deal_id" text NOT NULL,
	"seq" integer NOT NULL,
	"event" jsonb NOT NULL,
	"action_id" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deal_events_workspace_id_deal_id_seq_pk" PRIMARY KEY("workspace_id","deal_id","seq"),
	CONSTRAINT "deal_events_action" UNIQUE("workspace_id","action_id")
);
--> statement-breakpoint
CREATE TABLE "deals" (
	"workspace_id" text NOT NULL,
	"id" text NOT NULL,
	"agent" text NOT NULL,
	"seller" text NOT NULL,
	"phone" text NOT NULL,
	"address" text NOT NULL,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"property_id" text,
	"arv_estimate" integer,
	"repair_estimate" integer,
	"facts" jsonb NOT NULL,
	"version" integer NOT NULL,
	CONSTRAINT "deals_workspace_id_id_pk" PRIMARY KEY("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "workspaces" (
	"id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"seeded_on" date NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"drafts_on" date,
	"draft_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "workspaces_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "deal_events" ADD CONSTRAINT "deal_events_workspace_id_deal_id_deals_workspace_id_id_fk" FOREIGN KEY ("workspace_id","deal_id") REFERENCES "public"."deals"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "workspaces_last_seen" ON "workspaces" USING btree ("last_seen_at");