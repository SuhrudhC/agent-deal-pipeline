# Plan, draft 2

Draft 1 is in `docs/log/plans/`. What the reviewers changed is in `docs/log/plan-review-1.md`.

## The insight

Deals do not slip because Daniel lacks a board. They slip because nothing happens when he does nothing. A spreadsheet row looks the same on day 1 and day 12. The product's job is to make inaction visible.

Two rules carry it:

1. **Every live deal has a next step with a date.**
2. **Silence has a limit, set by the stage, and only reaching the seller resets it.** Trying does not count. Moving a card does not count. Pushing a date does not count.

## Stages

Lead, Evaluating, Offer out, Negotiating, Under contract, Closed. "Fell apart" is an outcome with a required reason, not a column.

| Stage | Quiet limit | Stage limit | Needed to enter |
| --- | --- | --- | --- |
| Lead | 2 | 14 | |
| Evaluating | 3 | 7 | |
| Offer out | 2 | 7 | Our offer price |
| Negotiating | 2 | 10 | Our offer price |
| Under contract | 5, or 2 in the final week | none, contract dates instead | Agreed price, closing date |
| Closed | | | Funded confirmation |

Quiet limits count Monday to Saturday. Stage limits and contract dates count calendar days. "Today" is US Central. The limits are our judgment, not an industry standard, and live in one file.

- **Forward:** to any later live stage, if everything needed by the skipped stages is filled in. Closed only from Under contract.
- **Backward:** to any earlier live stage, reason required.
- **Fell apart:** from any live stage, reason required, optional "check back on" date that resurfaces it.
- **Reopen:** to the stage it left, needs a next step, plus a new closing date if under contract.
- **Closed:** can be undone for mis-taps, back to Under contract.
- Revised offers are recorded inside Negotiating without a stage move.

## Touches

Every call, text, email or visit is logged as **Reached**, **No answer** or **They contacted us**. Only the first and last reset the quiet clock.

## Attention

One row per deal, showing its top reason and "+1 more". In rank order:

1. **Closing passed**, or a **contract item late**
2. **New, not called**: a lead nobody has tried yet, flagged the same day
3. **Overdue**: next step date is in the past
4. **Not answering**: three tries in a row without reaching them
5. **Kept pushing**: next step pushed three times without contact
6. **Quiet**: past the limit. A next step still ahead buys up to twice the limit, no more
7. **Closing soon**: within 3 days, or a contract item due within 2
8. **Due today**
9. **Stuck**: past the stage limit. Daniel moves it, ends it, or keeps it 5 more days with a reason
10. **Check back**: a fell-apart deal whose date has arrived

"Waiting on seller until [date]" pauses Quiet, 7 days at most. A next step cannot be dated after closing.

Under contract carries four dated items (earnest money, inspection end, title clear, investor buyer confirmed), the closing date, and an optional "Blocked by".

## Daniel

Opens on the list, not the scene. First 5 rows, then "after that". Each row is handled in place: tap to call, outcome, suggested next date. Then closings this week. Then all deals by stage, with search and chips (needs attention, closing this week, stage). A quick lead form: seller, phone, address.

## Priya

A plain-language answer first. Then counts and value by stage, where deals are stuck and why, closings this week and at risk, flagged deals untouched for 3+ days, load per agent, conversion and average days in stage with sample sizes.

She sees everyone's deals and cannot move them. She can leave one open question per deal, which lands in the agent's morning, and reassign with a reason, which gives the new agent "Introduce yourself" due next day. Neither resets the quiet clock. Daniel can see what she sees.

**Value:** agreed price, else our latest offer, else asking price. Never the seller's counter. Signed, offered and asking are reported separately, never as one total.

**Conversion:** of deals that reached a stage and have since left it, the share that went on to a later stage. Deals still sitting in the stage are excluded.

## History

Append-only events. The deal row is updated in the same transaction. The deal page opens with a "what happened" summary built from events.

## AI in the product

Follow-up drafts that Daniel edits, then copies or opens in Messages or Mail. We never send. Code checks each draft: every dollar figure, date and address must match the record, and internal numbers (ARV, repairs, estimated room) must never reach the seller. The checker is tested with deliberately bad drafts. Without a model it falls back to a template, labelled as one. "Asked us not to contact" blocks drafts.

## Demo access

No login. A Daniel or Priya switch, enforced on the server. Each visitor gets their own workspace, seeded relative to that day, and the screen says so. A link carries it to a phone. Reset button.

## Data

The 30 seed properties become Daniel's deals. A seeded generator adds a few more for two other agents and enough finished deals for conversion rates. ARV, repairs and rent always labelled as estimates. P010 and P014 are underwater at asking. The five Pending properties are under contract.

## Stack

Next.js, TypeScript, Postgres on Neon through Vercel, Drizzle, PGlite for local development and tests, Vitest, Playwright. three.js through react-three-fiber, lazy-loaded.

**Repo is private. The app is public on Vercel.** Reviewers need an invite to the repo.

## Order of work

1. Rules, pure functions. Tests written from this document by an agent that has not seen the code.
2. Skeleton deployed with the real database. Redeploy and prove data survives.
3. Daniel's flow, deployed. Priya's view, deployed. Then drafts.
4. The visual world, on top of an app that already works without it. Never between Daniel and the list, still on phones.
5. Review against the rubric, fix gaps, then logs.

## Visual idea

Slipping is physical. Each live deal is an object: across is stage, and how far it has slid toward the edge is how much of its silence limit is used up. Reach the seller and it climbs back.
