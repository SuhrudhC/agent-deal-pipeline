"use client";

import { useState } from "react";
import type { Day } from "@/domain/calendar";
import { LIVE_STAGES, STAGE_LABEL, type Stage } from "@/domain/stages";
import type { DealView } from "@/view/deal";
import { dollars, plural } from "@/view/format";
import { isClosingWithin } from "@/view/morning";
import { PlainRow } from "./DealRowItem";

type Chip = "attention" | "closing";
const SECTIONS: Stage[] = [...LIVE_STAGES, "closed", "fell_apart"];

export function AllDeals({ deals, today }: { deals: DealView[]; today: Day }) {
  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<Chip | null>(null);
  const [stage, setStage] = useState<Stage | "">("");

  const wanted = search.trim().toLowerCase();
  const found = deals.filter(
    (deal) =>
      [deal.address, deal.seller, deal.place, deal.phone].some((text) => text.toLowerCase().includes(wanted)) &&
      (chip !== "attention" || deal.reasons.length > 0) &&
      (chip !== "closing" || isClosingWithin(deal, today, 7)) &&
      (stage === "" || deal.facts.stage === stage),
  );
  const toggle = (value: Chip) => setChip(chip === value ? null : value);
  const detail = (deal: DealView) =>
    [
      deal.seller,
      deal.value.amount > 0 ? `${dollars(deal.value.amount)} ${deal.value.basis}` : "price not known",
      deal.reasons[0]?.text,
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <>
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
          <select aria-label="Stage" value={stage} onChange={(event) => setStage(event.target.value as Stage | "")}>
            <option value="">Any stage</option>
            {SECTIONS.map((value) => (
              <option key={value} value={value}>
                {STAGE_LABEL[value]}
              </option>
            ))}
          </select>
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
                <PlainRow key={deal.id} deal={deal} detail={detail(deal)} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
