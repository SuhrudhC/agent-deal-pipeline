import { z } from "zod";
import { isDay } from "@/domain/calendar";
import { CONTRACT_ITEMS } from "@/domain/deal";
import { FELL_APART_REASONS, LIVE_STAGES } from "@/domain/stages";

/** Shapes and sizes only. Whether an action makes sense is for the rules in src/domain. */
/** Postgres refuses this character, so catch it here with words a person can act on. */
const plain = z.string().refine((value) => !value.includes("\0"), "Remove the hidden character and try again.");
const day = z.string().refine(isDay, "Pick a date.");
const words = plain.trim().max(1000, "Keep it under 1,000 characters.");
const price = z
  .number("Enter a price.")
  .int("Use whole dollars.")
  .positive("Enter a price.")
  .max(100_000_000, "That price is too high.");
const keysOf = <T extends object>(object: T) => Object.keys(object) as [keyof T & string];

const nextStep = z.object({
  what: plain.trim().max(120, "Keep it under 120 characters."),
  due: day,
  waiting: z.boolean().optional(),
});

const action = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("touched"),
    channel: z.enum(["call", "text", "email", "visit"]),
    outcome: z.enum(["reached", "no_answer", "they_contacted_us"]),
    note: words.optional(),
    nextStep,
  }),
  z.object({ type: z.literal("next_step_set"), nextStep }),
  z.object({
    type: z.literal("moved"),
    to: z.enum([...LIVE_STAGES, "closed", "fell_apart"]),
    reason: words.optional(),
    fellApartReason: z.enum(keysOf(FELL_APART_REASONS)).optional(),
    checkBackOn: day.optional(),
    offerPrice: price.optional(),
    agreedPrice: price.optional(),
    closingOn: day.optional(),
    nextStep: nextStep.optional(),
    funded: z.boolean().optional(),
    theyContactedUs: z.boolean().optional(),
  }),
  z.object({ type: z.literal("noted"), text: words }),
  z.object({ type: z.literal("offer_revised"), offerPrice: price }),
  z.object({ type: z.literal("closing_changed"), closingOn: day, reason: words }),
  z.object({
    type: z.literal("contract_item_set"),
    kind: z.enum(keysOf(CONTRACT_ITEMS)),
    due: day,
    done: z.boolean(),
  }),
  z.object({ type: z.literal("kept"), until: day, reason: words }),
  z.object({ type: z.literal("question_asked"), text: words }),
  z.object({ type: z.literal("question_answered"), text: words }),
  z.object({ type: z.literal("undone"), target: z.number().int().positive() }),
]);

export const changeInput = z.object({
  dealId: z.string().max(80),
  actionId: z.uuid(),
  version: z.number().int().positive(),
  action,
});

export const leadInput = z.object({
  actionId: z.uuid(),
  seller: plain.trim().min(1, "Enter the seller's name.").max(80),
  phone: plain.trim().min(7, "Enter a phone number.").max(30),
  address: plain.trim().min(3, "Enter the address.").max(120),
  askingPrice: z.number().int().min(0).max(100_000_000),
});

export const draftInput = z.object({
  dealId: z.string().max(80),
  mention: plain.trim().max(200, "Keep it under 200 characters."),
});

/** First message for each field, ready to show beside it. */
export function inputProblems(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(
    error.issues.toReversed().map((issue) => [
      issue.path.filter((part) => part !== "action")[0]?.toString() ?? "form",
      issue.message,
    ]),
  );
}
