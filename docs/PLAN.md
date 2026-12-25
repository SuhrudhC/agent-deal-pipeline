# Plan, draft 3

Earlier drafts are in `docs/log/plans/`. What reviewers changed is in `docs/log/plan-review-1.md` and `plan-review-2.md`.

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
- **Reopen:** to the stage it left, needs a next step, plus a new closing date if under contract. "Asked us not to contact" reopens only if they contacted us.
- **Closing passed:** Daniel closes it, changes the closing date with a reason, or ends it.
- **Undo:** the latest action on a deal can be undone by whoever did it. Undo is itself an event that voids the earlier one. Voided events count in no clock and no statistic.
- Revised offers are recorded inside Negotiating without a stage move.

## Touches

Every call, text, email or visit is logged as **Reached**, **No answer** or **They contacted us**. Only the first and last reset the quiet clock. Logging a touch always sets the next step in the same action. A new lead starts with "First call", due today.

Quiet days count from the latest of last contact, creation and reopening. The deal is flagged when the count goes past the limit. Moving stage or reopening restarts the stage clock.

## Attention

One row per deal, showing its top reason and "+1 more". In rank order:

1. **Closing passed**, or a **contract item late**
2. **Closing now**: today or tomorrow
3. **New, not called**: a lead nobody has tried yet, flagged the same day
4. **Overdue**: next step date is in the past
5. **Priya asked** something and has no answer yet
6. **Not answering**: three tries in a row without reaching them
7. **Kept pushing**: next step moved later three times without contact
8. **Quiet**: past the limit. A next step still ahead buys up to twice the limit, no more
9. **Closing soon**: within 3 days, or a contract item due within 2
10. **Due today**
11. **Stuck**: past the stage limit. Daniel moves it, ends it, or keeps it up to 5 more days with a reason
12. **Check back**: a fell-apart deal whose date has arrived

**Handled today:** a row leaves the morning list once a touch is logged today and the next step is after today. It moves to "Handled today" and Priya still sees its flag. If it is still past a limit tomorrow, it comes back. A passed closing or late contract item does not leave until it is fixed.

**Waiting on the seller** is a kind of next step. It pauses Quiet, runs 7 calendar days at most, and is allowed once per contact. When it ends, the full silence counts. No next step can be dated after a closing that is still ahead.

Under contract carries four dated items (earnest money, inspection end, title clear, investor buyer confirmed) and the closing date. The app suggests the dates; Daniel corrects them.

**Settled details** (raised by the independent test writer):

- A next step due today still counts as ahead. A wait or a keep covers its last day.
- When closing moves, unfinished title and buyer dates move with it. Earnest money and inspection do not, because the contract fixes them. A next step left after the new closing is pulled back to it.
- Reopening clears old misses, pushes and waits.
- Setting a later step while logging a touch or moving stage is not a push.
- A deal can be kept more than once, each time with a reason that stays in the history.
- Undo can be repeated, one step at a time, back to the deal's creation.

## Daniel

Opens on the list, not the scene. First 5 rows, then "after that". Each row is handled in place: tap to call, outcome, suggested next date. Then closings this week. Then all deals by stage, with search and chips (needs attention, closing this week, stage). A quick lead form: seller, phone, address.

## Priya

A plain-language answer first. Then counts and value by stage, where deals are stuck and why, closings this week and at risk, deals flagged for 3+ days with no action, live deals per agent, conversion and average days in stage with sample sizes.

She sees everyone's deals and cannot move them. She can leave one open question per deal, which lands in the agent's morning. It does not reset the quiet clock. Daniel can see what she sees.

**Value:** agreed price while Under contract or Closed, else our latest offer, else asking price. Never the seller's counter. Signed, offered and asking are reported separately, never as one total.

**Conversion:** advanced, divided by advanced plus fell apart from that stage. Skipped stages, backward moves and deals still in the stage are excluded.

## History

Append-only events. The current state of a deal is a replay of its events, and the deal row is updated in the same transaction. Each write locks the deal, ignores a repeated action id, and rejects a stale version. The deal page opens with a "what happened" summary built from events.

## AI in the product

Follow-up drafts that Daniel edits, then copies or opens in Messages or Mail. We never send. Code checks each draft: every dollar figure, date and address must match the record, and internal numbers (ARV, repairs, estimated room) must never reach the seller. The checker is tested with deliberately bad drafts. Without a model it falls back to a template, labelled as one. The model is sent allowlisted fields only, never raw notes or internal numbers. "Asked us not to contact" blocks drafts.

## Demo access

No login. A landing page with "Open as Daniel" and "Open as Priya". Pressing one creates a private workspace, seeded relative to that day, so crawlers create nothing. The role is enforced on the server. A link carries the workspace to a phone. Reset button.

## Data

The 30 seed properties become Daniel's deals. A seeded generator adds a few more for two other agents and enough finished deals for conversion rates. ARV, repairs and rent always labelled as estimates. P010 and P014 are underwater at asking. The five Pending properties are under contract.

## Stack

Next.js, TypeScript, Postgres on Neon through Vercel, Drizzle, `pg` in production, PGlite for local development and tests, Vitest, Playwright. three.js through react-three-fiber, lazy-loaded.

**Repo is private. The app is public on Vercel:** https://agent-deal-pipeline-taupe.vercel.app Reviewers need an invite to the repo.

## Order of work

1. Rules, pure functions. Tests written from this document by an agent that has not seen the code.
2. Skeleton deployed with the real database. Redeploy and prove data survives.
3. Daniel's flow, deployed. Priya's view, deployed. Then drafts.
4. The visual world, on top of an app that already works without it. Never between Daniel and the list, still on phones.
5. Review against the rubric, fix gaps, then logs.

## Visual idea

Slipping is physical. Each live deal is an object: across is stage, and how far it has slid toward the edge is how much of its silence limit is used up. Reach the seller and it climbs back.

## Cut on purpose

Reassigning deals and a "Blocked by" field. One reviewer asked for both, another asked to cut both. The brief asks that Priya can see, not that she can manage, and a blocker already shows up as a late contract item or a note.
