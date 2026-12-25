# Plan review, round 1: what changes in draft 2

Not yet folded into PLAN.md. Engineering review still outstanding.

From the grader (about 64/100 as written):
- Upcoming next step suppresses Quiet, with a cap. Stage moves are not contact.
- Add quick lead form, search plus chips (needs attention, closing this week, stage), visible timeline.
- Deploy a skeleton with a real database right after the rules; redeploy per slice; check data survives a redeploy.
- Independent agent writes rule tests from the spec. Test the draft checker with deliberately bad drafts.
- 3D comes after the plain app, lazy-loaded, never in the way of the list, static on phones.
- Conversion = reached a stage and later any further stage; exclude deals still in the stage.
- Tell visitors on screen that they have their own workspace.

From the real estate reviewer:
- Touch outcomes: reached, no answer, they contacted us. Three misses = Not answering.
- "Waiting on seller until <date>" pauses Quiet, max 7 days. Otherwise next step at most twice the quiet limit away.
- Quiet days (Mon-Sat): Lead 2, Evaluating 3, Offer out 2, Negotiating 2, Under contract 5 (2 in the final week). New lead never contacted flags the same day.
- Stage limits: Lead 14, Evaluating 7, Offer out 7, Negotiating 10, Under contract none (dates instead).
- Under contract checklist with dates: earnest money, inspection end, title clear, investor buyer confirmed, closing. Blocked by.
- Three pushes without contact is a flag, visible to Priya.
- Order: closing passed or contract item late; new lead not called; overdue; not answering or pushed; quiet; closing within 3 days and ready; due today; stuck. One row per deal, top reason, "+1 more". Show 5 first.
- Skipping forward is fine if every skipped gate is filled. Closed needs funded confirmation and undo. Reopen needs a next step.
- Stuck offers: move, end, or keep 5 more days with a reason. Fell apart can carry a "check back on" date.
- Priya: one open question per deal, reassign with a reason, closings at risk, flagged and untouched 3+ days, load per agent.
- Value: agreed price, else our latest offer, else asking. Never the seller's counter. Report signed, offered, asking separately.
- Fell-apart reasons: price gap; numbers didn't work; title, lien or heirs; condition at inspection; sold to someone else; seller changed mind; investor buyer backed out; stopped answering; asked not to be contacted (blocks drafts); other.
- Seed: P010 and P014 are underwater at asking (verified: -22k and -24k), use for "numbers didn't work". P009, P012, P022, P025, P028 are Pending, put them under contract.
