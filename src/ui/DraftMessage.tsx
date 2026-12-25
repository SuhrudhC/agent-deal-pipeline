"use client";

import { useState, useTransition } from "react";
import { MAX_DRAFT_LENGTH, draftProblems, type SellerSafeFacts } from "@/domain/draft";
import { draftMessage } from "@/server/actions";
import type { DealView } from "@/view/deal";
import { Field } from "./Field";

/** Drafts a text. Daniel edits it and sends it from his own phone. This app never sends anything. */
export function DraftMessage({ deal }: { deal: DealView }) {
  const [mention, setMention] = useState("");
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<{ source: "ai" | "template"; facts: SellerSafeFacts } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const problems = draft ? draftProblems(text, draft.facts) : [];
  const phone = deal.phone.replace(/[^\d+]/g, "");

  const ask = () =>
    start(async () => {
      setMessage(null);
      setCopied(false);
      try {
        const result = await draftMessage({ dealId: deal.id, mention });
        if (!result.ok) return setMessage(result.message);
        setDraft({ source: result.draft.source, facts: result.facts });
        setText(result.draft.text);
      } catch {
        setMessage("Could not write a draft. Check your signal and try again.");
      }
    });

  return (
    <div className="stack">
      <Field label="Anything to mention? You can leave this empty" hint="For example: we can close in two weeks. Your notes and our estimates are never shared with the AI.">
        {(props) => <input {...props} value={mention} maxLength={200} onChange={(e) => setMention(e.target.value)} />}
      </Field>
      <button className="button" disabled={pending} onClick={ask}>
        {pending ? "Writing" : draft ? "Write another" : "Write a draft"}
      </button>
      {message && (
        <p role="status" className="problem">
          {message}
        </p>
      )}
      {draft && (
        <>
          <Field
            label={draft.source === "ai" ? "Drafted by AI. Read it before you send it" : mention.trim()
                  ? `A standard text, because the AI is not available. It leaves out “${mention.trim()}”, so add that yourself`
                  : "A standard text, because the AI is not available. Edit it to sound like you"}
            hint={`${text.length} of ${MAX_DRAFT_LENGTH} characters`}
          >
            {(props) => <textarea {...props} rows={5} value={text} onChange={(event) => setText(event.target.value)} />}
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
