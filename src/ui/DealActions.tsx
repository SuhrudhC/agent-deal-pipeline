"use client";

import { useState } from "react";
import { addDays, type Day } from "@/domain/calendar";
import { CONTRACT_ITEMS, type ContractItemKind } from "@/domain/deal";
import {
  FELL_APART_REASONS,
  LIVE_STAGES,
  STAGE_LABEL,
  isLive,
  stageIndex,
  type FellApartReason,
  type Stage,
} from "@/domain/stages";
import { suggestNextStep } from "@/domain/suggest";
import type { MoveRequest } from "@/domain/transitions";
import type { DealView } from "@/view/deal";
import { dollars, longDay, relativeDay } from "@/view/format";
import { Field, FormProblem, priceProblem, readPrice } from "./Field";
import { useChange } from "./useChange";

type Props = { deal: DealView; today: Day };

function destinations({ facts }: DealView): Stage[] {
  if (facts.stage === "closed") return [];
  if (facts.fellApart) return [facts.fellApart.from];
  const live = LIVE_STAGES.filter((stage) => stage !== facts.stage);
  return [...live, ...(facts.stage === "under_contract" ? (["closed"] as const) : []), "fell_apart"];
}

/** Asks only for what the chosen stage still needs. The rules decide; this just collects. */
export function MoveForm({ deal, today }: Props) {
  const { send, pending, problems } = useChange(deal);
  const { facts } = deal;
  const [to, setTo] = useState<Stage | "">("");
  const [form, setForm] = useState<Record<string, string>>({});
  const [unread, setUnread] = useState<Record<string, string>>({});
  const set = (name: string) => (value: string) => setForm((old) => ({ ...old, [name]: value }));
  const options = destinations(deal);
  if (options.length === 0) return null;

  const live = to !== "" && isLive(to);
  const reopening = facts.fellApart !== null;
  const back = live && isLive(facts.stage) && stageIndex(to) < stageIndex(facts.stage);
  const needsOffer = live && stageIndex(to) >= stageIndex("offer_out") && facts.offerPrice === null;
  const signing = to === "under_contract";
  const reoffering = to === "offer_out" && back;
  const open = facts.stage === "under_contract" ? facts.contractItems.filter((item) => !item.done) : [];

  const submit = () => {
    if (to === "") return;
    const text = (name: string) => form[name]?.trim() || undefined;
    const move: MoveRequest = {
      to,
      reason: text("reason"),
      fellApartReason: text("fellApartReason") as FellApartReason | undefined,
      checkBackOn: text("checkBackOn"),
      offerPrice: readPrice(form.offerPrice ?? ""),
      agreedPrice: readPrice(form.agreedPrice ?? ""),
      closingOn: text("closingOn"),
      funded: form.funded === "yes" ? true : undefined,
      theyContactedUs: form.theyContactedUs === "yes" ? true : undefined,
      nextStep: live ? { what: form.what ?? "", due: form.due || today } : undefined,
    };
    const misread = Object.fromEntries(
      ["offerPrice", "agreedPrice"].flatMap((name) => {
        const problem = priceProblem(form[name] ?? "");
        return problem ? [[name, problem]] : [];
      }),
    );
    setUnread(misread);
    if (Object.keys(misread).length > 0) return;
    send({ type: "moved", ...move }, () => {
      setTo("");
      setForm({});
    });
  };

  const input = (name: string, label: string, type = "text", problem = unread[name] ?? problems[name]) => (
    <Field label={label} problem={problem}>
      {(props) => (
        <input
          {...props}
          type={type}
          {...(type === "date" ? { min: today } : {})}
          {...(name.endsWith("Price") ? { inputMode: "numeric" as const } : {})}
          value={form[name] ?? ""}
          onChange={(event) => set(name)(event.target.value)}
        />
      )}
    </Field>
  );
  const check = (name: string, label: string) => (
    <>
      <label className="check">
        <input
          type="checkbox"
          checked={form[name] === "yes"}
          onChange={(event) => set(name)(event.target.checked ? "yes" : "")}
        />
        {label}
      </label>
      {problems[name] && <p className="problem">{problems[name]}</p>}
    </>
  );

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Field label={reopening ? "Reopen this deal" : "Move to"} problem={problems.to}>
        {(props) => (
          <select {...props} value={to} onChange={(event) => {
              // What was typed for one stage must not travel along to another.
              const next = event.target.value as Stage | "";
              setTo(next);
              if (next !== "" && isLive(next)) {
                const { what, due } = suggestNextStep(next, "reached", today, null);
                setForm({ what, due });
              } else setForm({});
              setUnread({});
            }}>
            <option value="">Pick a stage</option>
            {options.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_LABEL[stage]}
              </option>
            ))}
          </select>
        )}
      </Field>
      {needsOffer && input("offerPrice", "Our offer")}
      {reoffering && facts.offerPrice !== null && input("offerPrice", `Our offer, if it is no longer ${dollars(facts.offerPrice)}`)}
      {signing && input("agreedPrice", "Agreed price")}
      {signing && input("closingOn", "Closing date", "date")}
      {back && input("reason", "Why it moved back")}
      {to === "closed" && open.length > 0 && (
        <p>Not ticked off yet: {open.map((item) => CONTRACT_ITEMS[item.kind].toLowerCase()).join(", ")}.</p>
      )}
      {to === "closed" && check("funded", "The money has arrived")}
      {to === "fell_apart" && (
        <>
          <Field label="Why" problem={problems.fellApartReason}>
            {(props) => (
              <select
                {...props}
                value={form.fellApartReason ?? ""}
                onChange={(event) => set("fellApartReason")(event.target.value)}
              >
                <option value="">Pick a reason</option>
                {Object.entries(FELL_APART_REASONS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {form.fellApartReason !== "do_not_contact" && input("checkBackOn", "Check back on, if worth another try", "date")}
        </>
      )}
      {reopening && facts.fellApart?.reason === "do_not_contact" && live && check("theyContactedUs", "They contacted us")}
      {live && (
        <>
          <div className="pair">
            {input("what", "Next step", "text", problems.nextStep)}
            {input("due", "When", "date")}
          </div>
          {facts.nextStep && (
            <p className="hint">
              Replaces: {facts.nextStep.what}, {relativeDay(facts.nextStep.due, today)}.
            </p>
          )}
        </>
      )}
      {to !== "" && (
        <>
          <FormProblem problems={problems} shown={Object.keys(problems).filter((name) => name !== "form")} />
          <button className="button primary" disabled={pending}>
            {pending ? "Moving" : `Move to ${STAGE_LABEL[to]}`}
          </button>
        </>
      )}
    </form>
  );
}

/** `brief` is the version inside the morning list: only what is still open, soonest first. */
export function ContractChecklist({
  deal,
  today,
  readOnly,
  brief = false,
  onSaved,
}: Props & { readOnly: boolean; brief?: boolean; onSaved?: () => void }) {
  const { send, pending, problems } = useChange(deal);
  const [closingOn, setClosingOn] = useState("");
  const [reason, setReason] = useState("");
  const [ticked, setTicked] = useState<ContractItemKind | null>(null);
  const all = Object.keys(CONTRACT_ITEMS).flatMap(
    (kind) => deal.facts.contractItems.find((item) => item.kind === kind) ?? [],
  );
  const items = brief ? all.filter((item) => !item.done).toSorted((a, b) => a.due.localeCompare(b.due)) : all;
  const save = (kind: ContractItemKind, due: Day, done: boolean) =>
    due &&
    send({ type: "contract_item_set", kind, due, done }, () => {
      setTicked(done ? kind : null);
      onSaved?.();
    });
  return (
    <section>
      {brief ? (
        <p>Tick it off, or change the date.</p>
      ) : (
        <>
          <h2>Contract</h2>
          <p>
            Closing {deal.facts.closingOn && relativeDay(deal.facts.closingOn, today)}
            {!readOnly && ". The dates below are suggestions until you match them to the contract."}
          </p>
        </>
      )}
      <ul className="checklist">
        {items.map(({ kind, due, done }) => (
          <li key={kind} className={!done && due < today ? "late" : ""}>
            <label className="check">
              <input
                type="checkbox"
                checked={done}
                disabled={readOnly || pending}
                onChange={(event) => save(kind, due, event.target.checked)}
              />
              {CONTRACT_ITEMS[kind]}
            </label>
            {readOnly || done ? (
              <span className="num">{done ? "Done" : longDay(due)}</span>
            ) : (
              <input
                type="date"
                aria-label={`${CONTRACT_ITEMS[kind]} due date`}
                defaultValue={due}
                key={due}
                disabled={pending}
                onBlur={(event) => event.target.value !== due && save(kind, event.target.value, done)}
              />
            )}
          </li>
        ))}
      </ul>
      {ticked && deal.facts.nextStep && (
        <div className="stack">
          <p>
            <strong>{CONTRACT_ITEMS[ticked]} is done.</strong> Is the next step still right?
          </p>
          <NextStepForm
            key={`${deal.facts.nextStep.what} ${deal.facts.nextStep.due}`}
            deal={deal}
            today={today}
            onSaved={() => setTicked(null)}
          />
        </div>
      )}
      {!readOnly && !brief && (
        <details>
          <summary>Change the closing date</summary>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              send({ type: "closing_changed", closingOn, reason }, () => setReason(""));
            }}
          >
            <Field label="New closing date" problem={problems.closingOn}>
              {(props) => (
                <input {...props} type="date" min={today} value={closingOn} onChange={(e) => setClosingOn(e.target.value)} />
              )}
            </Field>
            <Field label="Why it moved" problem={problems.reason}>
              {(props) => <input {...props} value={reason} onChange={(event) => setReason(event.target.value)} />}
            </Field>
            <button className="button" disabled={pending}>
              Change closing
            </button>
          </form>
        </details>
      )}
      <FormProblem problems={problems} shown={["closingOn", "reason"]} />
    </section>
  );
}

/** One box, one button: notes, Priya's question, Daniel's answer. */
export function WordsForm({
  deal,
  type,
  label,
  button,
  onSaved,
}: {
  deal: DealView;
  type: "noted" | "question_asked" | "question_answered";
  label: string;
  button: string;
  onSaved?: () => void;
}) {
  const { send, pending, problems } = useChange(deal);
  const [text, setText] = useState("");
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        send({ type, text }, () => {
          setText("");
          onSaved?.();
        });
      }}
    >
      <Field label={label} problem={problems.text ?? problems.form}>
        {(props) => <textarea {...props} rows={2} value={text} onChange={(event) => setText(event.target.value)} />}
      </Field>
      <button className="button" disabled={pending}>
        {pending ? "Saving" : button}
      </button>
    </form>
  );
}

export function NextStepForm({ deal, today, onSaved }: Props & { onSaved?: () => void }) {
  const { send, pending, problems } = useChange(deal);
  const step = deal.facts.nextStep;
  const [what, setWhat] = useState(step?.what ?? "");
  const [due, setDue] = useState(step?.due ?? today);
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        send({ type: "next_step_set", nextStep: { what, due } }, onSaved);
      }}
    >
      <div className="pair">
        <Field label="Next step" problem={problems.nextStep}>
          {(props) => <input {...props} value={what} onChange={(event) => setWhat(event.target.value)} />}
        </Field>
        <Field label="When">
          {(props) => <input {...props} type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} />}
        </Field>
      </div>
      <p className="hint">Moving the date does not count as talking to {deal.seller.split(" ")[0]}.</p>
      <FormProblem problems={problems} shown={["nextStep"]} />
      <button className="button" disabled={pending}>
        {pending ? "Saving" : "Change next step"}
      </button>
    </form>
  );
}

export function KeepForm({ deal, today }: Props) {
  const { send, pending, problems } = useChange(deal);
  const [reason, setReason] = useState("");
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        send({ type: "kept", until: addDays(today, 5), reason });
      }}
    >
      <p>Move it on, end it, or keep it here 5 more days and say why.</p>
      <Field label="Why it is worth keeping" problem={problems.reason ?? problems.form}>
        {(props) => <input {...props} value={reason} onChange={(event) => setReason(event.target.value)} />}
      </Field>
      <button className="button" disabled={pending}>
        Keep 5 more days
      </button>
    </form>
  );
}

export function OfferForm({ deal }: { deal: DealView }) {
  const { send, pending, problems } = useChange(deal);
  const [offer, setOffer] = useState("");
  const [unread, setUnread] = useState<string>();
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        const offerPrice = readPrice(offer);
        if (offerPrice === undefined) return setUnread(priceProblem(offer) ?? "Enter our offer.");
        setUnread(undefined);
        send({ type: "offer_revised", offerPrice }, () => setOffer(""));
      }}
    >
      <Field label="New offer" problem={unread ?? problems.offerPrice ?? problems.form}>
        {(props) => <input {...props} inputMode="numeric" value={offer} onChange={(e) => setOffer(e.target.value)} />}
      </Field>
      <button className="button" disabled={pending}>
        Change our offer
      </button>
    </form>
  );
}
