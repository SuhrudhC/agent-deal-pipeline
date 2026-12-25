"use client";

import { useEffect, useRef, useState } from "react";
import { DraftDemo, JamDemo, ListDemo, LogDemo } from "./Demos";
import { ScrollWords } from "./ScrollWords";

const JOBS = [
  {
    id: "call",
    title: "See who to call",
    text: "Open it in the morning and the list is already in order. Late contracts first, then new leads, then sellers who have gone quiet. Every deal says why it is there.",
    Demo: ListDemo,
  },
  {
    id: "log",
    title: "Log the call",
    text: "Tap what happened. Write a note if you like: say “call back Thursday” and Thursday becomes the next step. The deal leaves your list.",
    Demo: LogDemo,
  },
  {
    id: "text",
    title: "Get the text written",
    text: "It drafts a follow-up and checks it before you see it. You edit it and send it from your own phone. Nothing is ever sent for you.",
    Demo: DraftDemo,
  },
  {
    id: "jam",
    title: "Find the jam",
    text: "Managers see every stage at once: how many deals, how much money, and where they stop moving. No status meeting.",
    Demo: JamDemo,
  },
];

/** The list stays put and lights up the job that is being shown beside it. */
export function HowItWorks() {
  const [active, setActive] = useState(0);
  const cards = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.job));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const card of cards.current?.children ?? []) watch.observe(card);
    return () => watch.disconnect();
  }, []);
  return (
    <section className="paper how" id="how" aria-labelledby="how-title">
      <ScrollWords id="how-title">One list tells you who to call, and why. Here is a day with it.</ScrollWords>
      <div className="how-body">
        <nav className="how-list" aria-label="What it does">
          {JOBS.map(({ id, title }, index) => (
            <a key={id} href={`#${id}`} aria-current={index === active ? "true" : undefined}>
              {title}
            </a>
          ))}
        </nav>
        <div className="how-cards" ref={cards}>
          {JOBS.map(({ id, title, text, Demo }, index) => (
            <article key={id} id={id} data-job={index}>
              <div className="demo-box" aria-hidden="true">
                <Demo />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
