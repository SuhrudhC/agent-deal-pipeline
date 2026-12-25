"use client";

import { useState } from "react";
import type { Actor } from "@/domain/events";
import { guideCookie } from "./guideCookie";

const STEPS: Record<Actor, { title: string; text: string }[]> = {
  agent: [
    { title: "Start at the top", text: "Each deal says what is wrong." },
    { title: "Do it, then log it", text: "The next step fills itself in." },
    { title: "Watch it climb", text: "Talk to a seller and the house goes up." },
  ],
  manager: [
    { title: "Find the jam", text: "The headline names the stage." },
    { title: "Open those deals", text: "See who has each one, and why." },
    { title: "Ask one question", text: "It lands in that agent’s morning." },
  ],
};

export function Guide({ role, seen }: { role: Actor; seen: boolean }) {
  const [open, setOpen] = useState(!seen);
  const close = () => {
    document.cookie = `${guideCookie(role)}=seen; path=/; max-age=31536000; samesite=lax`;
    setOpen(false);
  };
  if (!open) {
    return (
      <button className="link" onClick={() => setOpen(true)}>
        How this works
      </button>
    );
  }
  return (
    <section className="guide" aria-label="How this works">
      <ol>
        {STEPS[role].map(({ title, text }, index) => (
          <li key={title}>
            <span className="guide-step">{index + 1}</span>
            <h2>{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <button className="button" onClick={close}>
        Got it
      </button>
    </section>
  );
}
