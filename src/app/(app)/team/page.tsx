import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { DEMO_AGENT } from "@/domain/agents";
import { STAGE_LABEL, STAGE_LIMITS, isLive } from "@/domain/stages";
import { getPageData, hasSeenGuide } from "@/server/page";
import { PlainRow } from "@/ui/DealRowItem";
import { Guide } from "@/ui/Guide";
import { plural, relativeDay } from "@/view/format";
import { isClosingWithin } from "@/view/morning";
import { moneyWords, teamView, weekWords } from "@/view/team";

export const metadata: Metadata = { title: "Pipeline" };

export default async function Team() {
  const { rows, deals, today, role } = await getPageData();
  const team = teamView(rows, deals, today);
  const live = deals.filter((deal) => isLive(deal.facts.stage));
  const flagged = live.filter((deal) => deal.reasons.length > 0).length;
  const closings = deals.filter((deal) => isClosingWithin(deal, today, 7));
  const questions = deals.filter((deal) => deal.facts.openQuestion !== null);
  const { jam } = team;
  const stuckWords = jam && plural(jam.stuck, "deal has sat", "deals have sat");
  const most = Math.max(...team.stages.map((stage) => stage.count), 1);
  // Daniel can read this page, but only opens his own deals.
  const manager = role === "manager";
  const canOpen = (agent: string) => manager || agent === DEMO_AGENT;

  return (
    <>
      <div className="page-head">
        <h1>{team.headline}</h1>
        <p className="lede">
          {jam
            ? `${stuckWords} there longer than ${STAGE_LIMITS[jam.stage].stageDays} days.${manager ? " Open them and ask what is holding each one up." : ""}`
            : "No deal has sat in a stage longer than its limit."}
        </p>
        <div className="page-actions">
          {jam && manager && (
            <Link className="button primary" href={`/deals?stage=${jam.stage}&stuck=1`}>
              See the {plural(jam.stuck, "stuck deal")}
            </Link>
          )}
          {manager && <Guide role="manager" seen={await hasSeenGuide("manager")} />}
          <a className="link to-picture" href="#picture">
            See the picture
          </a>
        </div>
      </div>
      <dl className="facts">
        <div>
          <dt>Now</dt>
          <dd>
            {plural(live.length, "live deal")}, {flagged} need a hand
          </dd>
        </div>
        <div>
          <dt>This week</dt>
          <dd>{weekWords(team.changes)}</dd>
        </div>
        <div>
          <dt>Money</dt>
          <dd>{moneyWords(team.money)}</dd>
        </div>
      </dl>
      <section>
        <h2>By stage</h2>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Pipeline by stage">
          <table className="stages">
            <thead>
              <tr>
                <th scope="col">Stage</th>
                <th scope="col">Live</th>
                <th scope="col">Need a hand</th>
                <th scope="col">Stuck</th>
                <th scope="col">Value</th>
                <th scope="col">Move on</th>
                <th scope="col">Average stay</th>
              </tr>
            </thead>
            <tbody>
              {team.stages.map((stage) => (
                <tr key={stage.stage} className={stage === jam ? "jam" : ""}>
                  <th scope="row">
                    {manager ? <Link href={`/deals?stage=${stage.stage}`}>{STAGE_LABEL[stage.stage]}</Link> : STAGE_LABEL[stage.stage]}
                    <span
                      className="load"
                      aria-hidden="true"
                      style={{ "--count": stage.count / most, "--flagged": stage.count === 0 ? 0 : stage.needAttention / stage.count } as CSSProperties}
                    />
                  </th>
                  <td data-label="Live" className="num">{stage.count}</td>
                  <td data-label="Need a hand" className="num">{stage.needAttention}</td>
                  <td data-label="Stuck" className="num">{stage.stuck}</td>
                  <td data-label="Value">{moneyWords(stage.value)}</td>
                  <td data-label="Move on">
                    {stage.conversion.rate === null
                      ? "Too early"
                      : `${Math.round(stage.conversion.rate * 100)}%, ${stage.conversion.advanced} of ${stage.conversion.decided}`}
                  </td>
                  <td data-label="Average stay">
                    {stage.averageDays.days === null
                      ? "Too early"
                      : `${stage.averageDays.days.toFixed(1)} days, from ${stage.averageDays.stays}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">
          “Stuck” means longer in the stage than its limit. “Move on” counts deals that advanced against those that fell apart there. Deals still in the
          stage are left out. Signed, offered and asking money are never added together.
        </p>
      </section>

      {team.ignored.length > 0 && (
        <section>
          <h2>No action in 3 days</h2>
          <ul className="rows">
            {team.ignored.map((deal) => (
              <PlainRow
                key={deal.id}
                deal={deal}
                detail={`${deal.agentName}. ${deal.reasons[0]?.text ?? ""}`}
                linked={canOpen(deal.agent)}
              />
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>By agent</h2>
        <ul className="agents">
          {team.agents.map((agent) => (
            <li key={agent.id}>
              {manager ? <Link href={`/deals?agent=${agent.id}`}>{agent.name}</Link> : <strong>{agent.name}</strong>}: {plural(agent.live, "live deal")}, {agent.needAttention} need a hand
            </li>
          ))}
        </ul>
      </section>

      {closings.length > 0 && (
        <section>
          <h2>Closing this week</h2>
          <ul className="agents">
            {closings.map((deal) => (
              <li key={deal.id}>
                <strong>{deal.address}</strong> {relativeDay(deal.facts.closingOn!, today)}, {deal.agentName}.{" "}
                {deal.reasons.some((reason) => reason.kind === "contract_late") ? deal.reasons[0]!.text : "Nothing late"}
              </li>
            ))}
          </ul>
        </section>
      )}
      {questions.length > 0 && (
        <section>
          <h2>Waiting on an answer</h2>
          <ul className="agents">
            {questions.map((deal) => (
              <li key={deal.id}>
                {canOpen(deal.agent) ? <Link href={`/deal/${deal.id}`}>{deal.address}</Link> : deal.address},{" "}
                {deal.agentName}: {deal.facts.openQuestion}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
