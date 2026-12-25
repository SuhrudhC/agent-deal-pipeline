import type { AgentId } from "@/domain/agents";
import type { Day } from "@/domain/calendar";
import type { DealEvent } from "@/domain/events";
import { DANIEL } from "./daniel";
import { property } from "./properties";
import { tell } from "./story";
import { TEAM, teamIdentity } from "./team";

export interface SeedDeal {
  id: string;
  agent: AgentId;
  seller: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  propertyId: string | null;
  arvEstimate: number | null;
  repairEstimate: number | null;
  events: DealEvent[];
}

/** 555-01xx numbers are reserved for fiction, so nobody real gets a call. */
const fictionalPhone = (index: number) => `(214) 555-01${String(index).padStart(2, "0")}`;

/** Every deal a new visitor starts with, dated around the day they arrive. */
export function seedDeals(today: Day): SeedDeal[] {
  const daniel = DANIEL.map(({ propertyId, seller, started, lines }, index): SeedDeal => {
    const { address, city, state, list_price, arv_estimate, repair_estimate } = property(propertyId);
    return {
      id: propertyId,
      agent: "daniel",
      seller,
      phone: fictionalPhone(index),
      address,
      city,
      state,
      propertyId,
      arvEstimate: arv_estimate,
      repairEstimate: repair_estimate,
      events: tell(started, list_price, lines, today),
    };
  });
  const team = TEAM.map(({ agent, started, askingPrice, lines }, index): SeedDeal => ({
    id: `T${String(index + 1).padStart(3, "0")}`,
    agent,
    ...teamIdentity(index),
    phone: fictionalPhone(DANIEL.length + index),
    propertyId: null,
    arvEstimate: null,
    repairEstimate: null,
    events: tell(started, askingPrice, lines, today),
  }));
  return [...daniel, ...team];
}
