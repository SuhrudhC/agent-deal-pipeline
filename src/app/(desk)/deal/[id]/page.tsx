import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STAGE_LABEL, isLive } from "@/domain/stages";
import { getPageData } from "@/server/page";
import {
  ContractChecklist,
  KeepForm,
  MoveForm,
  NextStepForm,
  OfferForm,
  WordsForm,
} from "@/ui/DealActions";
import { UndoButton } from "@/ui/DealRowItem";
import { DraftMessage } from "@/ui/DraftMessage";
import { ReasonIcon } from "@/ui/icons";
import { TouchForm } from "@/ui/TouchForm";
import { dollars, longDay, relativeDay } from "@/view/format";
import { historyLines, whatHappened } from "@/view/history";

export const metadata: Metadata = { title: "Deal" };

export default async function DealPage({ params, searchParams }: PageProps<"/deal/[id]">) {
  const { plan } = await searchParams;
  const { id } = await params;
  const { mine, rows, today, role } = await getPageData();
  const deal = mine.find((entry) => entry.id === decodeURIComponent(id));
  if (!deal) notFound();
  const { events } = rows.find((row) => row.id === deal.id)!;
  const { facts } = deal;
  const canEdit = role === "agent";
  const live = isLive(facts.stage);
  const stuck = deal.reasons.some((reason) => reason.kind === "stuck");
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

  return (
    <article className="deal">
      <h1>{deal.address}</h1>
      <div className="panel">
        <p className="lede">
          {deal.seller}
          {deal.place && `, ${deal.place}`}. {STAGE_LABEL[facts.stage]}
          {canEdit ? "" : `, ${deal.agentName}’s deal`}.
        </p>

        {deal.reasons.length > 0 && (
          <ul className="reasons">
            {deal.reasons.map((reason) => (
              <li key={reason.kind} className={reason.kind === "contract_late" ? "late" : ""}>
                <ReasonIcon kind={reason.kind} /> {reason.text}
              </li>
            ))}
          </ul>
        )}

        <section>
          <h2>What happened</h2>
          <p>{whatHappened(events, facts, today)}</p>
          {facts.nextStep && (
            <p>
              <strong>Next:</strong> {facts.nextStep.what}, {relativeDay(facts.nextStep.due, today)}.
            </p>
          )}
          {canEdit && live && (
            <details open={plan === "1"}>
              <summary>Change the next step without calling</summary>
              <NextStepForm key={`${facts.nextStep?.what} ${facts.nextStep?.due}`} deal={deal} today={today} />
            </details>
          )}
          {facts.fellApart?.checkBackOn && <p>Check back {relativeDay(facts.fellApart.checkBackOn, today)}.</p>}
        </section>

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

        {canEdit && live && (
          <section>
            <h2>Log a call or visit</h2>
            <TouchForm deal={deal} today={today} />
          </section>
        )}
        {facts.stage === "under_contract" && <ContractChecklist deal={deal} today={today} readOnly={!canEdit} />}
        {canEdit && facts.stage !== "closed" && (
          <section>
            <h2>{live ? "Move it" : "Reopen it"}</h2>
            <MoveForm deal={deal} today={today} />
          </section>
        )}
        {canEdit && stuck && (
          <section>
            <h2>Stuck here</h2>
            <KeepForm deal={deal} today={today} />
          </section>
        )}
        {canEdit && live && (
          <section>
            <h2>Follow up by text</h2>
            <DraftMessage deal={deal} />
          </section>
        )}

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
          {canEdit && (
            <details>
              <summary>Add a note</summary>
              <WordsForm deal={deal} type="noted" label="Note. Sellers never see these" button="Add note" />
            </details>
          )}
          <ol className="history">
            {historyLines(events).map((line) => (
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
      </div>
    </article>
  );
}
