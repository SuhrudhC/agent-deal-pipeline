import { readDraftRequest, writeDraft } from "@/server/draft";

/**
 * The AI's version of a text. Not a server action, because those run one at a time:
 * a slow model would hold up every call Daniel tries to log meanwhile.
 */
export async function POST(request: Request) {
  const asked = await readDraftRequest(await request.json().catch(() => null));
  if (!asked.ok) return Response.json({ text: null, stopped: [] }, { status: 400 });
  return Response.json(await writeDraft(asked.facts, asked.session));
}
