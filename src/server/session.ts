import { cookies } from "next/headers";
import { cache } from "react";
import { getDb } from "@/db/client";
import { findWorkspace, loadDeals, touchWorkspace, type Workspace } from "@/db/workspaces";
import type { AgentId } from "@/domain/agents";
import { centralDay, type Day } from "@/domain/calendar";
import type { Actor } from "@/domain/events";

const WORKSPACE_COOKIE = "workspace";
const ROLE_COOKIE = "role";
const NINETY_DAYS = 60 * 60 * 24 * 90;

/** The demo has one agent you can be. The others are there for Priya to compare. */
export const DEMO_AGENT: AgentId = "daniel";

export interface Session {
  workspace: Workspace;
  role: Actor;
  today: Day;
}

const options = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: NINETY_DAYS,
} as const;

/** Who is asking, and which copy of the demo is theirs. One lookup per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const jar = await cookies();
  const token = jar.get(WORKSPACE_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const workspace = await findWorkspace(db, token);
  if (!workspace) return null;
  const now = new Date();
  await touchWorkspace(db, workspace, now);
  const role = jar.get(ROLE_COOKIE)?.value === "manager" ? "manager" : "agent";
  return { workspace, role, today: centralDay(now) };
});

export const getDeals = cache(async (workspaceId: string) => loadDeals(await getDb(), workspaceId));

export async function rememberWorkspace(token: string): Promise<void> {
  (await cookies()).set(WORKSPACE_COOKIE, token, options);
}

export async function rememberRole(role: Actor): Promise<void> {
  (await cookies()).set(ROLE_COOKIE, role, options);
}
