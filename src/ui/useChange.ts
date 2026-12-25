"use client";

import { useRef, useState, useTransition } from "react";
import type { DealAction } from "@/domain/events";
import { changeDeal } from "@/server/actions";

type Target = { id: string; version: number };

/**
 * One id per attempt. Sending the same thing again keeps the id, so a retry after lost signal is
 * saved once. Changing what is sent makes it a new attempt, so the correction is not ignored.
 */
export function useAttempt() {
  const last = useRef<{ id: string; content: string } | null>(null);
  return {
    idFor(content: unknown): string {
      const key = JSON.stringify(content);
      if (last.current?.content !== key) last.current = { id: crypto.randomUUID(), content: key };
      return last.current.id;
    },
    done: () => {
      last.current = null;
    },
  };
}

/** Sends one change to a deal. */
export function useChange(deal: Target) {
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const attempt = useAttempt();

  const send = (action: DealAction, onSaved?: () => void) =>
    start(async () => {
      try {
        const result = await changeDeal({
          dealId: deal.id,
          version: deal.version,
          actionId: attempt.idFor({ deal: deal.id, action }),
          action,
        });
        attempt.done();
        if (!result.ok) return setProblems(result.problems);
        setProblems({});
        onSaved?.();
      } catch {
        setProblems({ form: "Not saved. Check your signal and try again. Nothing you typed is lost." });
      }
    });

  return { send, pending, problems };
}
