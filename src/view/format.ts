import { daysBetween, type Day } from "@/domain/calendar";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const weekday = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
});

export const dollars = (amount: number) => money.format(amount);

/** For totals, where the last few thousand do not matter. */
export function roughDollars(amount: number): string {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  return `$${Math.round(amount / 1_000)}K`;
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const longDay = (day: Day) => weekday.format(new Date(`${day}T00:00:00Z`));

/** "today", "tomorrow", "yesterday", or a short date. */
export function relativeDay(day: Day, today: Day): string {
  const away = daysBetween(today, day);
  if (away === 0) return "today";
  if (away === 1) return "tomorrow";
  if (away === -1) return "yesterday";
  return longDay(day);
}

export const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
