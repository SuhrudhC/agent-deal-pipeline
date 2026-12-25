"use client";

import { useState } from "react";
import { AGENTS, type AgentId } from "@/domain/agents";
import type { Day } from "@/domain/calendar";
import { LIVE_STAGES, STAGE_LABEL, type Stage } from "@/domain/stages";
import type { DealView } from "@/view/deal";
import { dollars, plural } from "@/view/format";
import { isClosingWithin } from "@/view/morning";
import { useLightOnly } from "@/scene/highlight";
import { PlainRow } from "./DealRowItem";

type Chip = "attention" | "closing" | "stuck";
const SECTIONS: Stage[] = [...LIVE_STAGES, "closed", "fell_apart"];

const stuckReason = (deal: DealView) => deal.reasons.find((reason) => reason.kind === "stuck");

/** `everyone` is Priya's version: names on each row and a filter by agent. */
export function AllDeals({
  deals,
  today,
  everyone,
  start,
}: {
  deals: DealView[];
  today: Day;
  everyone: boolean;
  start: { stage: Stage | ""; agent: AgentId | ""; stuck: boolean };
}) {
  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<Chip | null>(start.stuck ? "stuck" : null);
  const [stage, setStage] = useState<Stage | "">(start.stage);
  const [agent, setAgent] = useState<AgentId | "">(start.agent);

  const wanted = search.trim().toLowerCase();
  const words = wanted.split(/\s+/);
  const digits = /^[\d\s()+.-]{4,}$/.test(wanted) ? wanted.replace(/\D/g, "") : null;
  // Everything except the stage, so each stage can say how many it would show.
  const matching = deals.filter(
    (deal) =>
      (words.every((word) => [deal.address, deal.seller, deal.place, deal.phone].join(" ").toLowerCase().includes(word)) ||
        (digits !== null && deal.phone.replace(/\D/g, "").includes(digits))) &&
      (agent === "" || deal.agent === agent) &&
      (chip !== "attention" || deal.reasons.length > 0) &&
      (chip !== "closing" || isClosingWithin(deal, today, 7)) &&
      (chip !== "stuck" || stuckReason(deal) !== undefined),
  );
  const inStage = (value: Stage | "") => (value === "" ? matching : matching.filter((deal) => deal.facts.stage === value));
  const found = inStage(stage);
  useLightOnly(found.length === deals.length ? null : found.map((deal) => deal.id));
  // A deal opened from here knows the way back to the same list.
  const query = new URLSearchParams({
    ...(stage && { stage }),
    ...(agent && { agent }),
    ...(chip === "stuck" && { stuck: "1" }),
  }).toString();
  const toggle = (value: Chip) => setChip(chip === value ? null : value);
  const detail = (deal: DealView) =>
    [
      everyone ? deal.agentName : deal.seller,
      deal.value.amount > 0 ? `${dollars(deal.value.amount)} ${deal.value.basis}` : "price not known",
      (chip === "stuck" ? stuckReason(deal) : deal.reasons[0])?.text,
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <>
      <div className="page-head">
        <h1>
          {chip === "stuck" && stage
            ? `${found.length} stuck in ${STAGE_LABEL[stage]}.`
            : everyone
              ? "Every deal"
              : "All your deals"}
        </h1>
        <p className="lede">
          {chip === "stuck" && everyone
            ? "Open one and ask what is holding it up."
            : "Pick a stage, or search for a seller. A green dot means it is fine."}
        </p>
      </div>
      <div className="stage-tabs" role="group" aria-label="Stage">
        {(["", ...SECTIONS] as const).map((value) => (
          <button key={value} aria-pressed={stage === value} onClick={() => setStage(value)}>
            {value === "" ? "All" : STAGE_LABEL[value]} <span>{inStage(value).length}</span>
          </button>
        ))}
      </div>
      <div className="filters">
        <input
          type="search"
          aria-label="Search by address, seller, city or phone"
          placeholder="Address, seller, city or phone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="choices small">
          <button aria-pressed={chip === "attention"} onClick={() => toggle("attention")}>
            Needs attention
          </button>
          <button aria-pressed={chip === "closing"} onClick={() => toggle("closing")}>
            Closing this week
          </button>
          <button aria-pressed={chip === "stuck"} onClick={() => toggle("stuck")}>
            Stuck
          </button>
          {everyone && (
            <select aria-label="Agent" value={agent} onChange={(event) => setAgent(event.target.value as AgentId | "")}>
              <option value="">Any agent</option>
              {Object.entries(AGENTS).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      <p role="status" className="muted">
        {found.length === 0 ? "Nothing matches. Try fewer words or clear a filter." : plural(found.length, "deal")}
      </p>
      {SECTIONS.map((section) => {
        const here = found.filter((deal) => deal.facts.stage === section);
        if (here.length === 0) return null;
        return (
          <section key={section}>
            <h2>
              {STAGE_LABEL[section]} <span className="count">{here.length}</span>
            </h2>
            <ul className="rows">
              {here.map((deal) => (
                <PlainRow key={deal.id} deal={deal} detail={detail(deal)} from={query} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
