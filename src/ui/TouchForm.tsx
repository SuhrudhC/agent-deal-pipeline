"use client";

import { useState } from "react";
import type { Channel, TouchOutcome } from "@/domain/events";
import { isLive } from "@/domain/stages";
import { dayInText, suggestNextStep } from "@/domain/suggest";
import type { Day } from "@/domain/calendar";
import type { DealView } from "@/view/deal";
import { relativeDay } from "@/view/format";
import { Field, FormProblem } from "./Field";
import { useChange } from "./useChange";

const OUTCOMES: { value: TouchOutcome; label: string }[] = [
  { value: "reached", label: "Reached them" },
  { value: "no_answer", label: "No answer" },
  { value: "they_contacted_us", label: "They contacted us" },
];
const CHANNELS: { value: Channel; label: string }[] = [
  { value: "call", label: "Call" },
  { value: "text", label: "Text" },
  { value: "email", label: "Email" },
  { value: "visit", label: "Visit" },
];

const CALL_BACK = "Call back";
/** "Call her back Thursday" is a plan, not only a date. */
const callsBack = (note: string, today: Day) => /\bcall\b/i.test(note) && dayInText(note, today) !== null;

/** Call, tap what happened, accept the suggested next step. Three taps when nothing needs typing. */
export function TouchForm({ deal, today, onSaved }: { deal: DealView; today: Day; onSaved?: () => void }) {
  const { send, pending, problems } = useChange(deal);
  const [outcome, setOutcome] = useState<TouchOutcome | null>(null);
  const [channel, setChannel] = useState<Channel>("call");
  const [note, setNote] = useState("");
  const [what, setWhat] = useState("");
  const [due, setDue] = useState("");
  const [dueTouched, setDueTouched] = useState(false);
  const [whatTouched, setWhatTouched] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const stage = deal.facts.stage;
  if (!isLive(stage)) return null;

  const choose = (value: TouchOutcome) => {
    const step = suggestNextStep(stage, value, today, deal.facts.closingOn, deal.facts.nextStep);
    setOutcome(value);
    if (!whatTouched) setWhat(callsBack(note, today) ? CALL_BACK : step.what);
    if (!dueTouched) setDue(dayInText(note, today) ?? step.due);
    setWaiting(false);
  };
  const writeNote = (text: string) => {
    setNote(text);
    const mentioned = dayInText(text, today);
    if (mentioned && !dueTouched) setDue(mentioned);
    if (callsBack(text, today) && !whatTouched) setWhat(CALL_BACK);
  };
  const mentioned = dayInText(note, today);
  const { closingOn } = deal.facts;
  const afterClosing = closingOn !== null && closingOn >= today && due > closingOn;

  return (
    <form
      className="touch"
      onSubmit={(event) => {
        event.preventDefault();
        if (!outcome) return;
        const nextStep = { what, due, ...(waiting ? { waiting: true } : {}) };
        send({ type: "touched", channel, outcome, nextStep, ...(note ? { note } : {}) }, () => {
          setOutcome(null);
          setNote("");
          setDueTouched(false);
          setWhatTouched(false);
          onSaved?.();
        });
      }}
    >
      <div className="touch-start">
        <a className="button primary" href={`tel:${deal.phone.replace(/[^\d+]/g, "")}`}>
          Call {deal.phone}
        </a>
      </div>
      <fieldset>
        <legend>What happened?</legend>
        <div className="choices">
          {OUTCOMES.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={outcome === value} onClick={() => choose(value)}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      {outcome && (
        <>
          <fieldset>
            <legend>How?</legend>
            <div className="choices small">
              {CHANNELS.map(({ value, label }) => (
                <button key={value} type="button" aria-pressed={channel === value} onClick={() => setChannel(value)}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <Field
            label="Note, if anything matters"
            problem={problems.note}
            hint={mentioned && due === mentioned ? `Next step set to ${relativeDay(mentioned, today)}, from your note.` : undefined}
          >
            {(props) => (
              <textarea {...props} rows={2} value={note} onChange={(event) => writeNote(event.target.value)} />
            )}
          </Field>
          <div className="pair">
            <Field label="Next step" problem={problems.nextStep}>
              {(props) => <input {...props} value={what} onChange={(event) => { setWhat(event.target.value); setWhatTouched(true); }} />}
            </Field>
            <Field label="When" problem={afterClosing ? `Closing is ${relativeDay(closingOn, today)}. Pick a day before it.` : undefined}>
              {(props) => (
                <input
                  {...props}
                  type="date"
                  min={today}
                  value={due}
                  onChange={(event) => {
                    setDue(event.target.value);
                    setDueTouched(true);
                  }}
                />
              )}
            </Field>
          </div>
          {outcome !== "no_answer" && (
            <label className="check">
              <input type="checkbox" checked={waiting} onChange={(event) => setWaiting(event.target.checked)} />
              They asked for time. Don’t flag this as quiet until then.
            </label>
          )}
          <FormProblem problems={problems} shown={["note", "nextStep"]} />
          <button className="button primary" disabled={pending}>
            {pending ? "Saving" : "Save"}
          </button>
        </>
      )}
    </form>
  );
}
