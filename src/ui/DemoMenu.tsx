"use client";

import { useState } from "react";
import { resetDemo } from "@/server/actions";

/** Says whose data this is, carries it to a phone, and puts it back. */
export function DemoMenu({ sharePath, seededDaysAgo }: { sharePath: string; seededDaysAgo: number }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = () => {
    const link = `${window.location.origin}${sharePath}`;
    navigator.clipboard.writeText(link).then(
      () => setCopied("Copied. Open it on your phone. Anyone with the link can change this copy."),
      () => setCopied(link),
    );
  };
  return (
    <details className="demo-menu">
      <summary>Your demo copy</summary>
      <div className="demo-panel">
        <p>Only you see this copy. The people and deals are invented.</p>
        {seededDaysAgo > 0 && (
          <p>It was set up {seededDaysAgo === 1 ? "yesterday" : `${seededDaysAgo} days ago`}, so deals have gone quiet since. Reset for a fresh day.</p>
        )}
        <button className="button" onClick={copy}>
          Copy link for your phone
        </button>
        {copied && <p role="status">{copied}</p>}
        <form action={resetDemo}>
          <button className="button">Reset everything</button>
        </form>
      </div>
    </details>
  );
}
