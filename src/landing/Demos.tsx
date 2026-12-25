"use client";

import { createTimeline, stagger } from "animejs";
import { LIVE_STAGES, STAGE_LABEL } from "@/domain/stages";
import { ReasonIcon } from "@/ui/icons";
import { useTimeline } from "./useTimeline";

const ROW = 92;

/** A deal goes quiet and climbs to the top of the list by itself. */
export function ListDemo() {
  const root = useTimeline<HTMLDivElement>(() =>
    createTimeline({ loop: true, loopDelay: 2600, defaults: { ease: "inOut(3)", duration: 600 } })
      .add(".meter-fill", { scaleX: [0.25, 0.5, 0.75, 1], duration: 2000, ease: "linear" }, 500)
      .add(".mini-days", { textContent: [1, 4], modifier: Math.round, duration: 2000, ease: "linear" }, 500)
      .add(".mini-climber", { backgroundColor: ["#ffffff", "#fff0c2"], duration: 300 }, 2500)
      .add(".mini-climber", { y: [ROW * 2, 0], scale: [1, 1.04, 1], duration: 900 }, 2700)
      .add(".mini-other", { y: `+=${ROW}`, delay: stagger(60, { reversed: true }), duration: 700 }, 2800)
      .add(".mini-flag", { opacity: [0, 1], scale: [0.6, 1], duration: 350, ease: "outBack(2)" }, 3500)
      .label("shown", 3900),
  );
  return (
    <div className="mini mini-list" ref={root} style={{ height: ROW * 3 }}>
      <div className="mini-row mini-other">
        <strong>5139 Elm St</strong>
        <span>Closes in 3 days</span>
      </div>
      <div className="mini-row mini-other" style={{ transform: `translateY(${ROW}px)` }}>
        <strong>1238 Ash Dr</strong>
        <span>Call for an answer today</span>
      </div>
      <div className="mini-row mini-climber" style={{ transform: `translateY(${ROW * 2}px)` }}>
        <strong>3240 Elm Ct</strong>
        <span>
          Quiet days: <b className="mini-days">1</b>, limit 3
        </span>
        <span className="mini-flag">Call first</span>
        <span className="meter">
          <span className="meter-fill" />
        </span>
      </div>
    </div>
  );
}

const NOTE = "Spoke to her. Call back Thursday";

/** Two taps and a sentence. The date is read out of the sentence. */
export function LogDemo() {
  const root = useTimeline<HTMLDivElement>((element) => {
    const note = element.querySelector(".mini-note")!;
    const typed = { letters: 0 };
    return createTimeline({ loop: true, loopDelay: 2600, defaults: { ease: "out(3)", duration: 300 } })
      .add(".mini-chip.picked", { scale: [1, 0.94, 1], backgroundColor: ["#ffffff", "#0d2a1f"], color: ["#0d2a1f", "#ffffff"] }, 700)
      .add(typed, { letters: NOTE.length, duration: 1500, ease: "linear", onUpdate: () => (note.textContent = NOTE.slice(0, Math.round(typed.letters))) }, 1300)
      .add(".mini-when", { backgroundColor: ["#ffffff", "#ffc21a", "#fff0c2"], duration: 700 }, 2850)
      .add(".mini-when .from", { opacity: [1, 0], y: [0, -14] }, 2850)
      .add(".mini-when .to", { opacity: [0, 1], y: [14, 0] }, 2950)
      .label("shown", 3700);
  });
  return (
    <div className="mini mini-log" ref={root}>
      <strong>What happened?</strong>
      <div className="mini-chips">
        <span className="mini-chip picked">Reached them</span>
        <span className="mini-chip">No answer</span>
      </div>
      <span className="mini-field">
        <span className="mini-note">{NOTE}</span>
      </span>
      <span className="mini-field mini-when">
        Next call:
        <span className="swap">
          <span className="from">not set</span>
          <span className="to">Thursday</span>
        </span>
      </span>
    </div>
  );
}

const TEXT = "Hi Gloria, it’s Daniel. Did you get a chance to think about our offer? I can call whenever suits you.";
const CHECKS = ["No price she has not heard", "No date nobody agreed", "Nothing from your private notes"];

/** A text to the seller writes itself, then gets checked. */
export function DraftDemo() {
  const root = useTimeline<HTMLDivElement>((element) => {
    const bubble = element.querySelector(".mini-typed")!;
    const typed = { letters: 0 };
    return createTimeline({ loop: true, loopDelay: 2800, defaults: { ease: "out(3)" } })
      .add(typed, { letters: TEXT.length, duration: 2300, ease: "linear", onUpdate: () => (bubble.textContent = TEXT.slice(0, Math.round(typed.letters))) }, 400)
      .add(".mini-checks li", { opacity: [0.25, 1], x: [-8, 0], duration: 350, delay: stagger(260) }, 2900)
      .add(".mini-checks path", { strokeDashoffset: [1, 0], duration: 350, delay: stagger(260) }, 2950)
      .label("shown", 4100);
  });
  return (
    <div className="mini mini-draft" ref={root}>
      <p className="mini-bubble">
        <span className="mini-ghost">{TEXT}</span>
        <span className="mini-typed">{TEXT}</span>
      </p>
      <ul className="mini-checks">
        {CHECKS.map((check) => (
          <li key={check}>
            <svg viewBox="0 0 20 20" width="20" height="20" className="icon">
              <path d="M4 10.500l4 4 8-9" pathLength={1} strokeDasharray={1} />
            </svg>
            {check}
          </li>
        ))}
      </ul>
    </div>
  );
}

const COUNTS = [6, 5, 9, 4, 5];
const JAM = 2;

/** Deals pile up in one stage, and that stage lights up. */
export function JamDemo() {
  const root = useTimeline<HTMLDivElement>(() =>
    createTimeline({ loop: true, loopDelay: 2800, defaults: { ease: "out(4)" } })
      .add(".jam-block", { opacity: [0, 1], y: [-26, 0], duration: 420, delay: stagger(55) }, 200)
      .add(".jam-column.jammed .jam-block", { backgroundColor: ["#2c8a62", "#ffc21a"], duration: 300, delay: stagger(50) }, 2200)
      .add(".jam-note", { opacity: [0, 1], y: [8, 0], duration: 400 }, 2650)
      .label("shown", 3200),
  );
  return (
    <div className="mini mini-jam" ref={root}>
      <p className="jam-note">
        <ReasonIcon kind="stuck" /> The jam is at Offer out
      </p>
      <div className="jam-columns">
        {LIVE_STAGES.map((stage, index) => (
          <div key={stage} className={`jam-column ${index === JAM ? "jammed" : ""}`}>
            <span className="jam-stack">
              {Array.from({ length: COUNTS[index]! }, (_, block) => (
                <span key={block} className="jam-block" />
              ))}
            </span>
            <b>{COUNTS[index]}</b>
            <span>{STAGE_LABEL[stage].replace("Under contract", "Contract")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
