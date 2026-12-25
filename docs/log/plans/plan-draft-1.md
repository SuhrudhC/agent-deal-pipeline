# Plan, draft 1

## The insight

Deals do not slip because Daniel lacks a board. They slip because nothing happens when he does nothing. A spreadsheet row looks the same on day 1 and day 12. So the product's job is to make inaction visible and to make it impossible to leave a live deal without a next move.

Two rules carry the product:

1. **Every live deal has a next step with a date.** You cannot move a deal without setting one. Completing a step asks for the next.
2. **Silence has a limit, and the limit depends on the stage.** Past it, the deal slips, visibly, for both Daniel and Priya.

## Stages

Lead, Evaluating, Offer out, Negotiating, Under contract, Closed. "Fell apart" is an outcome reachable from any live stage, with a required reason, not a column.

| Stage | Meaning | Quiet limit (days without a real touch) | Stage limit (days in stage) | Needed to enter |
| --- | --- | --- | --- | --- |
| Lead | Homeowner raised a hand, not yet qualified | 2 | 5 | |
| Evaluating | Walkthrough, repairs, value | 4 | 10 | |
| Offer out | Seller has our number | 3 | 7 | Offer price |
| Negotiating | Seller countered or is hesitating | 2 | 10 | |
| Under contract | Signed, heading to closing | 5 | 45 | Agreed price, closing date |

- Forward: one stage at a time, except Offer out to Under contract (seller simply accepts).
- Backward: Offer out to Evaluating, Negotiating to Evaluating, Under contract to Negotiating. Reason required.
- End: Closed only from Under contract. Fell apart from any live stage. A deal that fell apart can be reopened to the stage it left. Closed is final.

## Attention

Different problems, different names, never one opaque score:

- **Closing**: closing date within 3 days, or passed.
- **Overdue**: next step date is in the past.
- **Quiet**: no real touch for longer than the stage's quiet limit.
- **Stuck**: in the stage longer than its limit even though people are talking.
- **Due today**.

A real touch is a call, text, email, visit, or stage move. Internal notes and pushing a date do not reset the quiet clock. Pushes are counted ("pushed 3 times") because snoozing is how deals die politely.

## Daniel's morning

A ranked list, reasons in words, each row can be handled in place: log what happened, set the next step, done. Then closings this week. Then the board of all deals by stage.

## Priya

A plain-language answer first ("41 live deals, $8.1M. 9 need a hand. The jam is at Offer out."), what changed since last week, counts and value by stage, where deals are stuck and why, conversion and average days in stage (with sample sizes), by agent. She sees everyone's deals but cannot move them. She can leave a question on a deal, which lands in the agent's morning, and can reassign.

Value of a deal: agreed price, else latest offer or counter, else list price.

## History

Append-only events. The deal row is a projection written in the same transaction. The deal page opens with a "what happened" summary built from events.

## AI in the product

Follow-up drafts. Daniel edits, then copies or opens in Messages or Mail, and logs it. We never send. Each draft is checked by code: every dollar figure, date and address must match the record, and internal numbers (ARV, repairs, ceiling) must never appear in a message to the seller. Falls back to a template, labelled as such, if no model is available.

Typing "call her back Thursday" in a note offers Thursday as the next step (deterministic date parsing, no model).

## Demo access

No login. A switch for Daniel or Priya, enforced on the server. Each visitor gets their own workspace, seeded with dates relative to that day, so the demo never rots and reviewers do not overwrite each other. A link carries the workspace to a phone. Reset button.

## Data

All 30 seed properties become Daniel's deals. A seeded generator adds a few more for Daniel plus two other agents and enough finished deals for conversion rates to mean something. Documented.

## Stack

Next.js, TypeScript, Postgres on Neon through Vercel, Drizzle, PGlite for local development and tests, Vitest, Playwright, three.js through react-three-fiber.

## Visual idea to carry into the UI research

Slipping is physical. A 3D scene where each live deal is an object whose position means something: across is stage, and how far it has slid toward the edge is how much of its silence limit is used up. Touch it and it climbs back. The 3D is the data, with a plain list alongside for speed and accessibility.

## Order of work

Domain rules with tests, then database and actions, then plain screens, then the visual world, then deploy, then logs.
