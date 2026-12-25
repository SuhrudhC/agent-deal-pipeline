"use client";

import { useRef, useState, useTransition } from "react";
import type { DealAction } from "@/domain/events";
import { changeDeal } from "@/server/actions";

type Target = { id: string; version: number };

/**
 * Sends one change to a deal. The same attempt keeps its id until it succeeds,
 * so a double tap or a retry after lost signal is saved once.
 */
export function useChange(deal: Target) {
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const attempt = useRef<string | null>(null);

  const send = (action: DealAction, onSaved?: () => void) =>
    start(async () => {
      attempt.current ??= crypto.randomUUID();
      try {
        const result = await changeDeal({
          dealId: deal.id,
          version: deal.version,
          actionId: attempt.current,
          action,
        });
        attempt.current = null;
        if (!result.ok) return setProblems(result.problems);
        setProblems({});
        onSaved?.();
      } catch {
        setProblems({ form: "Not saved. Check your signal and try again. Nothing you typed is lost." });
      }
    });

  return { send, pending, problems };
}
