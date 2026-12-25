import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getDb } from "@/db/client";
import { findWorkspace } from "@/db/workspaces";
import { rememberRole, rememberWorkspace } from "@/server/session";

/** Opens an existing workspace on another device, then drops the secret from the address bar. */
export async function GET(_request: NextRequest, context: RouteContext<"/join/[token]">) {
  const { token } = await context.params;
  const workspace = /^[\w-]{10,64}$/.test(token) ? await findWorkspace(await getDb(), token) : null;
  if (!workspace) redirect("/?expired=1");
  await rememberWorkspace(workspace.token);
  await rememberRole("agent");
  redirect("/today");
}
