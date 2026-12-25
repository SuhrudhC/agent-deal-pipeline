import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLive } from "@/domain/stages";
import { getPageData } from "@/server/page";
import { ActionTabs, type Action } from "@/ui/ActionTabs";
import {
  ContractChecklist,
  KeepForm,
  MoveForm,
  NextStepForm,
  OfferForm,
  WordsForm,
} from "@/ui/DealActions";
import { DealSaved } from "@/ui/DealSaved";
import { UndoButton } from "@/ui/DealRowItem";
import { DraftMessage } from "@/ui/DraftMessage";
import { ReasonIcon } from "@/ui/icons";
import { Stepper } from "@/ui/Stepper";
import { TouchForm } from "@/ui/TouchForm";
import { dollars, longDay, relativeDay } from "@/view/format";
import { historyLines, whatHappened } from "@/view/history";

export const metadata: Metadata = { title: "Deal" };

export default async function DealPage({ params, searchParams }: PageProps<"/deal/[id]">) {
  const { show, from } = await searchParams;
  const { id } = await params;
  const { mine, rows, today, role } = await getPageData();
  const deal = mine.find((entry) => entry.id === decodeURIComponent(id));
  if (!deal) notFound();
  const { events } = rows.find((row) => row.id === deal.id)!;
  const { facts } = deal;
  const canEdit = role === "agent";
  const live = isLive(facts.stage);
  const price = facts.agreedPrice ?? facts.offerPrice ?? facts.askingPrice;
  const room =
    deal.arvEstimate !== null && deal.repairEstimate !== null && price > 0
      ? deal.arvEstimate - deal.repairEstimate - price
      : null;
  const numbers: [string, string][] = [
    ["Asking", facts.askingPrice > 0 ? dollars(facts.askingPrice) : "Not known"],
    ["Our offer", facts.offerPrice === null ? "None yet" : dollars(facts.offerPrice)],
    ...(facts.agreedPrice === null ? [] : [["Agreed", dollars(facts.agreedPrice)] as [string, string]]),
    ...(deal.arvEstimate === null ? [] : [["Value after repairs, estimate", dollars(deal.arvEstimate)] as [string, string]]),
    ...(deal.repairEstimate === null ? [] : [["Repairs, estimate", dollars(deal.repairEstimate)] as [string, string]]),
    ...(room === null ? [] : [["Room for the investor, estimate", dollars(room)] as [string, string]]),
  ];

  const kinds = new Set(deal.reasons.map((reason) => reason.kind));
  const actions: Action[] = [
    ...(live ? [{ id: "log", label: "Log a call", panel: <TouchForm deal={deal} today={today} /> }] : []),
    ...(live ? [{ id: "text", label: "Write a text", panel: <DraftMessage deal={deal} /> }] : []),
    {
      id: "note",
      label: "Add a note",
      panel: <WordsForm deal={deal} type="noted" label="Note. Sellers never see these" button="Add note" />,
    },
    ...(facts.stage === "under_contract"
      ? [{ id: "contract", label: "Contract", panel: <ContractChecklist deal={deal} today={today} readOnly={false} /> }]
      : []),
    ...(facts.stage === "closed"
      ? []
      : [
          {
            id: "move",
            label: live ? "Move stage" : "Reopen it",
            panel: (
              <>
                <MoveForm key={facts.stage} deal={deal} today={today} />
                {kinds.has("stuck") && <KeepForm deal={deal} today={today} />}
              </>
            ),
          },
        ]),
    ...(live
      ? [
          {
            id: "plan",
            label: "Next step",
            panel: <NextStepForm key={`${facts.nextStep?.what} ${facts.nextStep?.due}`} deal={deal} today={today} />,
          },
        ]
      : []),
  ];
  const first = deal.reasons[0]?.kind;
  const justSigned = facts.stage === "under_contract" && facts.stageSince === today;
  const asked = actions.find(({ id: name }) => name === show)?.id;
  const start =
    asked ?? (first === "contract_late" || justSigned ? "contract" : first === "stuck" ? "move" : "log");
  const lines = historyLines(events);
  const last = events.at(-1);
  const what =
    last?.type === "question_asked"
      ? `Sent to ${deal.agentName}`
      : last?.type === "question_answered"
        ? "Sent to Priya"
        : (lines.find((line) => line.seq === last?.seq)?.title ?? "");
  // Back to the same filtered list, or to where this person starts.
  const back =
    typeof from === "string"
      ? { href: `/deals?${from}` as const, label: new URLSearchParams(from).has("stuck") ? "Back to the stuck deals" : "Back to all deals" }
      : canEdit
        ? { href: "/today" as const, label: "Back to today" }
        : { href: "/team" as const, label: "Back to the team" };

  return (
    <article className="deal">
      <div className="page-head">
        <Link className="link back" href={back.href}>
          {back.label}
        </Link>
        <h1>{deal.address}</h1>
        <p className="lede">
          {deal.seller}
          {deal.place && `, ${deal.place}`}
          {!canEdit && `. ${deal.agentName}’s deal`}
        </p>
        <Stepper stage={facts.stage} />
      </div>

      {(deal.reasons.length > 0 || facts.nextStep) && (
        <div className={`needs ${deal.reasons.length === 0 ? "fine" : first === "contract_late" ? "late" : ""}`}>
          {deal.reasons.length > 0 ? (
            <ul className="reasons">
              {deal.reasons.map((reason) => (
                <li key={reason.kind}>
                  <ReasonIcon kind={reason.kind} /> {reason.text}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              <strong>Nothing is wrong here.</strong>
            </p>
          )}
          {facts.nextStep && (
            <p>
              Next: {facts.nextStep.what}, {relativeDay(facts.nextStep.due, today)}.
            </p>
          )}
        </div>
      )}

      <DealSaved deal={deal} what={what} undone={last?.type === "undone"} reached={last?.type === "touched" && last.outcome !== "no_answer"} />
      {canEdit && facts.openQuestion && (
        <section>
          <h2>Priya asked</h2>
          <p>{facts.openQuestion}</p>
          <WordsForm deal={deal} type="question_answered" label="Your answer" button="Answer Priya" />
        </section>
      )}
      {!canEdit && (
        <section>
          <h2>Ask {deal.agentName}</h2>
          {facts.openQuestion ? (
            <p>Waiting for an answer to: {facts.openQuestion}</p>
          ) : (
            <WordsForm deal={deal} type="question_asked" label={`Lands in ${deal.agentName}’s morning`} button="Ask" />
          )}
        </section>
      )}
      {canEdit && actions.length > 0 && <ActionTabs stage={facts.stage} actions={actions} start={start} />}
      {!canEdit && facts.stage === "under_contract" && <ContractChecklist deal={deal} today={today} readOnly />}

      <section>
        <h2>The story so far</h2>
        <p>{whatHappened(events, facts, today)}</p>
        {facts.fellApart?.checkBackOn && <p>Check back {relativeDay(facts.fellApart.checkBackOn, today)}.</p>}
      </section>

      <section>
        <h2>Numbers</h2>
        <dl className="numbers">
          {numbers.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="num">{value}</dd>
            </div>
          ))}
        </dl>
        {canEdit && live && facts.offerPrice !== null && facts.stage !== "under_contract" && (
          <details>
            <summary>Change our offer</summary>
            <OfferForm deal={deal} />
          </details>
        )}
      </section>

      <section>
        <h2>History</h2>
        <ol className="history">
          {lines.map((line) => (
            <li key={line.seq} className={line.undone ? "undone" : ""}>
              <time dateTime={line.on} className="num">
                {longDay(line.on)}
              </time>
              <div>
                <p>
                  {line.undone ? <s>{line.title}</s> : line.title}
                  {line.undone && " (undone)"}
                </p>
                {line.quote && <p className="quote">{line.quote}</p>}
                {line.seq === deal.undoable && <UndoButton deal={deal} label="Undo this" />}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
