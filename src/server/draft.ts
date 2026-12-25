import { generateText } from "ai";
import { getDb } from "@/db/client";
import { claimDraft } from "@/db/workspaces";
import { AGENTS, DEMO_AGENT } from "@/domain/agents";
import { draftProblems, draftPrompt, type SellerSafeFacts } from "@/domain/draft";
import { isLive } from "@/domain/stages";
import { draftInput } from "./input";
import { getDeals, getSession, type Session } from "./session";

/** Free, and slow: it thinks for 10 to 50 seconds. That is why nobody is made to wait for it. */
const MODEL = "recursive/flint-v1.1";
const TIMEOUT_MS = 55_000;

export type DraftRequest = { ok: true; facts: SellerSafeFacts; session: Session } | { ok: false; message: string };

/** Checks who is asking and about what, then picks the few facts a message may use. */
export async function readDraftRequest(raw: unknown): Promise<DraftRequest> {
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
  return { ok: true, facts, session };
}

/** The AI's text, or why there is none: `stopped` holds what the checker found, empty when no AI answered. */
export type AiDraft = { text: string } | { text: null; stopped: string[] };
const NO_ANSWER: AiDraft = { text: null, stopped: [] };

/** Asks the model for a draft, then lets code decide whether anyone gets to see it. */
export async function writeDraft(facts: SellerSafeFacts, session: Session): Promise<AiDraft> {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL) return NO_ANSWER;
  if (!(await claimDraft(await getDb(), session.workspace.id, session.today))) return NO_ANSWER;
  try {
    const { text } = await generateText({
      model: MODEL,
      prompt: draftPrompt(facts),
      reasoning: "low",
      maxOutputTokens: 1_500,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const problems = draftProblems(text, facts, true);
    if (problems.length === 0) return { text: text.trim() };
    console.warn("AI draft stopped", problems);
    return { text: null, stopped: problems };
  } catch (error) {
    console.warn("AI draft unavailable", error instanceof Error ? `${error.name}: ${error.message}` : "unknown");
  }
  return NO_ANSWER;
}
