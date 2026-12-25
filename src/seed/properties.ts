import raw from "../../data/properties.json";

export interface Property {
  id: string;
  address: string;
  city: string;
  state: string;
  list_price: number;
  arv_estimate: number;
  repair_estimate: number;
}

const byId = new Map((raw as Property[]).map((property) => [property.id, property]));

export function property(id: string): Property {
  const found = byId.get(id);
  if (!found) throw new Error(`No property ${id} in data/properties.json`);
  return found;
}
