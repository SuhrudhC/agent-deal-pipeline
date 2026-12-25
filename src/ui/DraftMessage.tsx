"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { MAX_DRAFT_LENGTH, draftProblems, type SellerSafeFacts } from "@/domain/draft";
import { startDraft } from "@/server/actions";
import type { AiDraft } from "@/server/draft";
import type { DealView } from "@/view/deal";
import { Field } from "./Field";

type Ai = "writing" | "used" | "waiting" | "stopped" | "none";

/**
 * Drafts a text. A standard one appears at once and the AI's version replaces it when ready, unless
 * Daniel has started typing. He sends it from his own phone. This app never sends anything.
 */
export function DraftMessage({ deal }: { deal: DealView }) {
  const [mention, setMention] = useState("");
  const [text, setText] = useState("");
  const [facts, setFacts] = useState<SellerSafeFacts | null>(null);
  const [ai, setAi] = useState<Ai>("none");
  const [aiText, setAiText] = useState("");
  const [stopped, setStopped] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const edited = useRef(false);
  const request = useRef<AbortController | null>(null);
  const problems = facts ? draftProblems(text, facts) : [];
  const phone = deal.phone.replace(/[^\d+]/g, "");
  useEffect(() => () => request.current?.abort(), []);

  const take = (words: string) => {
    setText(words);
    setAi("used");
  };

  const ask = () =>
    start(async () => {
      setMessage(null);
      setCopied(false);
      request.current?.abort();
      const asked = { dealId: deal.id, mention };
      try {
        const result = await startDraft(asked);
        if (!result.ok) return setMessage(result.message);
        edited.current = false;
        setFacts(result.facts);
        setText(result.text);
        setAi("writing");
        void askAi(asked);
      } catch {
        setMessage("Could not write a draft. Check your signal and try again.");
      }
    });

  async function askAi(asked: { dealId: string; mention: string }) {
    const controller = new AbortController();
    request.current = controller;
    let answer: AiDraft = { text: null, stopped: [] };
    try {
      const response = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(asked),
        signal: controller.signal,
      });
      if (response.ok) answer = (await response.json()) as AiDraft;
    } catch {
      // The standard text is already on screen, so there is nothing to rescue.
    }
    if (controller.signal.aborted) return;
    if (answer.text === null) {
      setStopped(answer.stopped);
      return setAi(answer.stopped.length > 0 ? "stopped" : "none");
    }
    if (!edited.current) return take(answer.text);
    setAiText(answer.text);
    setAi("waiting");
  }

  return (
    <div className="stack">
      <Field label="Anything to mention? You can leave this empty" hint="For example: we can close in two weeks. The AI sees this line. It never sees your notes or our estimates.">
        {(props) => <input {...props} value={mention} maxLength={200} onChange={(e) => setMention(e.target.value)} />}
      </Field>
      <button className="button" disabled={pending} onClick={ask}>
        {pending ? "Writing" : facts ? "Write another" : "Write a draft"}
      </button>
      {message && (
        <p role="status" className="problem">
          {message}
        </p>
      )}
      {facts && (
        <>
          <p role="status" className={ai === "writing" ? "ai-note writing" : "ai-note"}>
            {aiNote(ai, mention.trim(), stopped)}
          </p>
          {ai === "waiting" && (
            <button className="button" onClick={() => take(aiText)}>
              Use the AI version
            </button>
          )}
          <Field label={`Text to ${facts.sellerFirstName}`} hint={`${text.length} of ${MAX_DRAFT_LENGTH} characters`}>
            {(props) => (
              <textarea
                {...props}
                rows={5}
                value={text}
                onChange={(event) => {
                  edited.current = true;
                  setText(event.target.value);
                }}
              />
            )}
          </Field>
          {problems.length > 0 && (
            <div className="problem" role="alert">
              <p>Check this before sending:</p>
              <ul>
                {problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="actions">
            <a className="button primary" href={`sms:${phone}?&body=${encodeURIComponent(text)}`}>
              Open in Messages
            </a>
            <button
              className="button"
              onClick={() =>
                navigator.clipboard.writeText(text).then(
                  () => {
                    setMessage(null);
                    setCopied(true);
                  },
                  () => setMessage("Copying is blocked here. Select the text and copy it."),
                )
              }
            >
              Copy
            </button>
          </div>
          {copied && <p role="status">Copied. Once you have sent it, log it under “Log a call”.</p>}
        </>
      )}
    </div>
  );
}

function aiNote(ai: Ai, mention: string, stopped: string[]): string {
  switch (ai) {
    case "writing":
      return "Here is a standard text to start with. The AI is writing its own, which can take a minute.";
    case "used":
      return "Drafted by AI. Read it before you send it.";
    case "waiting":
      return "The AI has finished its version. Yours is still here.";
    case "stopped":
      return `This is the standard text. The AI’s version was stopped by our checks: ${stopped[0]}. Write another to let it try again.`;
    case "none":
      return mention
        ? `A standard text, because the AI is not available. It leaves out “${mention}”, so add that yourself.`
        : "A standard text, because the AI is not available. Edit it to sound like you.";
  }
}
