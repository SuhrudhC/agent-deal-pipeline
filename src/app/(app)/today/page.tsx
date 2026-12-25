import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isLive } from "@/domain/stages";
import { getPageData, hasSeenGuide } from "@/server/page";
import { HandledRow, PlainRow } from "@/ui/DealRowItem";
import { Guide } from "@/ui/Guide";
import { LeadForm } from "@/ui/LeadForm";
import { MorningList } from "@/ui/MorningList";
import { longDay, plural, relativeDay, sentence } from "@/view/format";
import { morning } from "@/view/morning";

export const metadata: Metadata = { title: "Today" };

export default async function Today() {
  const { mine, today, role } = await getPageData();
  if (role !== "agent") redirect("/team");
  const { toDo, checkBack, handled, closingThisWeek } = morning(mine, today);
  const live = mine.filter((deal) => isLive(deal.facts.stage)).length;
  const fine = live - toDo.length - handled.filter((deal) => isLive(deal.facts.stage)).length;
  const total = toDo.length + handled.length;

  return (
    <>
      <div className="page-head">
        <h1>{toDo.length === 0 ? "Nothing is slipping." : `${plural(toDo.length, "deal")} ${toDo.length === 1 ? "needs" : "need"} you.`}</h1>
        <p className="lede">
          {toDo.length === 0
            ? "Everyone has heard from you and has a next step. Add a lead, or look over all your deals."
            : "The most urgent is first. Deal with it here, and it leaves the list."}
        </p>
        {total > 0 && (
          <div className="done">
            <progress value={handled.length} max={total} aria-label="Handled today" />
            <span>
              {handled.length} of {total} done, {longDay(today)}
              {fine > 0 && `. ${plural(fine, "other is", "others are")} fine.`}
            </span>
          </div>
        )}
        <div className="page-actions">
          <Guide role={role} seen={await hasSeenGuide(role)} />
          <LeadForm />
          <a className="link to-picture" href="#picture">
            See the picture
          </a>
        </div>
      </div>
      <MorningList toDo={toDo} mine={mine} today={today} />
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
      {checkBack.length > 0 && (
        <section>
          <h2>Worth another try</h2>
          <ul className="rows">
            {checkBack.map((deal) => (
              <PlainRow key={deal.id} deal={deal} detail={`${deal.reasons[0]!.text}. ${deal.seller}`} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
