"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { recordAction } from "@/db/record";
import { addLead, createWorkspace, resetWorkspace } from "@/db/workspaces";
import { AGENTS, DEMO_AGENT } from "@/domain/agents";
import type { SellerSafeFacts } from "@/domain/draft";
import type { Actor } from "@/domain/events";
import { isLive } from "@/domain/stages";
import { writeDraft, type Draft } from "./draft";
import { changeInput, draftInput, inputProblems, leadInput } from "./input";
import { getDeals, getSession, rememberRole, rememberWorkspace } from "./session";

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

export async function draftMessage(
  raw: unknown,
): Promise<{ ok: true; draft: Draft; facts: SellerSafeFacts } | { ok: false; message: string }> {
  const session = await getSession();
  if (!session || session.role !== "agent") return { ok: false, message: "Only agents write to sellers." };
  const input = draftInput.safeParse(raw);
  if (!input.success) return { ok: false, message: input.error.issues[0]?.message ?? "Try again." };
  const deals = await getDeals(session.workspace.id);
  const deal = deals.find((row) => row.id === input.data.dealId && row.agent === DEMO_AGENT);
  if (!deal) return { ok: false, message: "You can only write about your own deals." };
  if (deal.facts.fellApart?.reason === "do_not_contact") {
    return { ok: false, message: `${deal.seller} asked us not to contact them.` };
  }
  if (!isLive(deal.facts.stage)) return { ok: false, message: "This deal has ended." };

  const signed = deal.facts.stage === "under_contract";
  const facts: SellerSafeFacts = {
    sellerFirstName: deal.seller.split(" ")[0] ?? deal.seller,
    agentName: AGENTS[DEMO_AGENT],
    address: deal.address,
    price: signed ? deal.facts.agreedPrice : deal.facts.offerPrice,
    closingOn: signed ? deal.facts.closingOn : null,
    mention: input.data.mention,
  };
  return { ok: true, facts, draft: await writeDraft(facts, session.workspace.id, session.today) };
}

export async function resetDemo(): Promise<void> {
  const session = await getSession();
  if (session) await resetWorkspace(await getDb(), session.workspace.id, session.today);
  revalidatePath("/", "layout");
  redirect(session?.role === "manager" ? "/team" : "/today");
}
