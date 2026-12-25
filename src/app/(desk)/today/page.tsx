import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isLive } from "@/domain/stages";
import { getPageData } from "@/server/page";
import { HandledRow, MorningRow, PlainRow } from "@/ui/DealRowItem";
import { LeadForm } from "@/ui/LeadForm";
import { longDay, plural, relativeDay, sentence } from "@/view/format";
import { morning } from "@/view/morning";

export const metadata: Metadata = { title: "Today" };

const FIRST = 5;

export default async function Today() {
  const { mine, today, role } = await getPageData();
  if (role !== "agent") redirect("/team");
  const { toDo, handled, closingThisWeek } = morning(mine, today);
  const live = mine.filter((deal) => isLive(deal.facts.stage)).length;
  const fine = live - toDo.filter((deal) => isLive(deal.facts.stage)).length;

  return (
    <>
      <h1>{toDo.length === 0 ? "Nothing is slipping." : `${plural(toDo.length, "deal")} ${toDo.length === 1 ? "needs" : "need"} you.`}</h1>
      <p className="lede">
        {longDay(today)}. {fine > 0 && `The other ${fine} live deals are fine.`}
      </p>
      <LeadForm />
      {toDo.length === 0 && (
        <p>Everyone has heard from you and has a next step. Add a lead, or look over all your deals.</p>
      )}
      <ol className="rows">
        {toDo.slice(0, FIRST).map((deal) => (
          <MorningRow key={deal.id} deal={deal} today={today} />
        ))}
      </ol>
      {toDo.length > FIRST && (
        <section>
          <h2>After that</h2>
          <ol className="rows">
            {toDo.slice(FIRST).map((deal) => (
              <MorningRow key={deal.id} deal={deal} today={today} />
            ))}
          </ol>
        </section>
      )}
      {handled.length > 0 && (
        <section>
          <h2>
            Handled today <span className="count">{handled.length}</span>
          </h2>
          <ul className="handled-list">
            {handled.map((deal) => (
              <HandledRow key={deal.id} deal={deal} today={today} />
            ))}
          </ul>
        </section>
      )}
      {closingThisWeek.length > 0 && (
        <section>
          <h2>Closing this week</h2>
          <ul className="rows">
            {closingThisWeek.map((deal) => (
              <PlainRow
                key={deal.id}
                deal={deal}
                detail={`${sentence(relativeDay(deal.facts.closingOn!, today))}, ${deal.seller}`}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
