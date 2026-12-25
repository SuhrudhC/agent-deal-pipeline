"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { recordAction } from "@/db/record";
import { addLead, createWorkspace, resetWorkspace } from "@/db/workspaces";
import { DEMO_AGENT } from "@/domain/agents";
import { templateDraft, type SellerSafeFacts } from "@/domain/draft";
import type { Actor } from "@/domain/events";
import { readDraftRequest } from "./draft";
import { changeInput, inputProblems, leadInput } from "./input";
import { getSession, rememberRole, rememberWorkspace } from "./session";

export type Outcome = { ok: true; id?: string } | { ok: false; problems: Record<string, string> };

const refuse = (form: string): Outcome => ({ ok: false, problems: { form } });
const SIGNED_OUT = "This demo has expired. Go back to the start to open a new one.";

export async function openDemo(role: Actor): Promise<void> {
  if (!(await getSession())) {
    const workspace = await createWorkspace(await getDb(), new Date());
    if (!workspace) redirect("/?full=1");
    await rememberWorkspace(workspace.token);
  }
  await rememberRole(role);
  redirect(role === "manager" ? "/team" : "/today");
}

export async function changeDeal(raw: unknown): Promise<Outcome> {
  const session = await getSession();
  if (!session) return refuse(SIGNED_OUT);
  const input = changeInput.safeParse(raw);
  if (!input.success) return { ok: false, problems: inputProblems(input.error) };

  const result = await recordAction(await getDb(), {
    ...input.data,
    workspaceId: session.workspace.id,
    actor: session.role,
    ...(session.role === "agent" ? { ownedBy: DEMO_AGENT } : {}),
    today: session.today,
  });
  switch (result.status) {
    case "saved":
      revalidatePath("/", "layout");
      return { ok: true };
    case "refused":
      return { ok: false, problems: result.problems };
    case "stale":
      revalidatePath("/", "layout");
      return refuse("This deal changed while you had it open. Here is the latest. Try again.");
    case "not_found":
      return refuse("You can only change your own deals.");
  }
}

export async function createLead(raw: unknown): Promise<Outcome> {
  const session = await getSession();
  if (!session) return refuse(SIGNED_OUT);
  if (session.role !== "agent") return refuse("Only agents add leads.");
  const input = leadInput.safeParse(raw);
  if (!input.success) return { ok: false, problems: inputProblems(input.error) };
  const id = await addLead(await getDb(), {
    ...input.data,
    workspaceId: session.workspace.id,
    agent: DEMO_AGENT,
    today: session.today,
  });
  if (!id) return refuse("This demo is full. Reset it to add more.");
  revalidatePath("/", "layout");
  return { ok: true, id };
}

/** A standard text, ready at once. The AI's version follows from /api/draft when it is done. */
export async function startDraft(
  raw: unknown,
): Promise<{ ok: true; text: string; facts: SellerSafeFacts } | { ok: false; message: string }> {
  const asked = await readDraftRequest(raw);
  return asked.ok ? { ok: true, text: templateDraft(asked.facts), facts: asked.facts } : asked;
}

export async function resetDemo(): Promise<void> {
  const session = await getSession();
  if (session) await resetWorkspace(await getDb(), session.workspace.id, session.today);
  revalidatePath("/", "layout");
  redirect(session?.role === "manager" ? "/team" : "/today");
}
