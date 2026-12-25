# Decision log

## The user and the problem

Daniel is a real estate agent with about thirty live deals in a spreadsheet, texts and sticky notes. His deals slip because when he does nothing, nothing happens. His manager, Priya, can't see where anything stands without asking. Success is Daniel knowing his day in 30 seconds, and Priya not needing the meeting.

## Five decisions

1. **Product: measure silence, and let only real contact reset it.**
   **Options:** days since the last edit; since the last activity; since we last reached the seller.
   **Why:** with the first two, four ignored texts or a dragged card make a deal look healthy. The third is what loses deals.

2. **Product: the list comes first, the picture second.**
   **Options:** a 3D board as the home screen; a kanban board; a ranked list with the picture beside it.
   **Why:** it should be interactive but simple, and the top priority should be obvious. The most urgent deal is already open. The picture shows what a list can't: how far each deal has drifted, and how many more go quiet if nobody calls.

3. **Product: signed, offered and asking money stay apart.**
   **Options:** one total; a total weighted by stage; three numbers.
   **Why:** one total mixes hopes with contracts, and any weights would be invented.

4. **Technical: a deal is a replay of its events.**
   **Options:** update the row; update it and keep a log beside it; store events and work the row out from them.
   **Why:** undo, history, conversion and "no action in 3 days" come from one record, so they can't disagree.

5. **Hosting: Vercel and Neon, with a private copy for each visitor.**
   **Options:** one shared demo; a login; a copy each.
   **Why:** the first curious visitor would wreck a shared demo, and a login is a wall. Copies are dated from the day you arrive, so the demo never goes stale.

## Assumptions

- **Quiet limits**, in working days: Lead 2, Evaluating 3, Offer out 2, Negotiating 2, Under contract 5, then 2 in the final week. A booked next step doubles the limit. I found no good benchmark, so these are judgment. If they are wrong, one file changes.
- **Agents work Monday to Saturday.** If not, one function changes.
- **Daniel buys from owners for investors.** If he mainly listed homes, the stages and the draft checks would change.
- **Repair and resale figures are estimates.** They are labelled that way and never reach a seller.
- **Every seller is invented.** The free AI model makes no promise about training on what it is sent. With real sellers I would pay for one that does.

**Seed data:** the 30 supplied properties are Daniel's deals. The sellers, stages, dates and notes are invented, including stale, overdue and failed deals. I added 31 generated deals so that Priya has a team and conversion rates mean something.

## What I cut

- **Sending messages.** A wrong text to a seller can't be undone. Daniel sends from his own phone.
- **Reassigning deals.** The brief says Priya needs to see. She can ask a question instead.
- **Reminders and calendar sync.** They need accounts and permissions a 24 hour demo can't earn.

## What broke

- **The interface, twice.** The first was plain. The second looked good but didn't say what the app was for. I rejected both, though every test passed. The third starts from one sentence: "Never lose a deal to silence."
- **The free AI model was too slow.** Given a list of rules, it thought for a minute and wrote nothing. Now it gets one line, code checks the rules, and a standard text shows until it finishes.
- **The wrong website.** The address I expected loaded fine, but it was a stranger's app. A status check alone would have put it in the submission.
- **A next step after closing.** Moving a closing earlier left the next step behind it. Tests written from the plan caught it.
- **A swallowed correction.** After a lost reply, a fixed form was answered "already saved". A reviewer found it, and the save id now depends on what is sent.

## Hosting and cost

Vercel Hobby, Neon Free and a free AI model: $0 a month. AI drafts are limited to 5 a minute for everyone together. Past that, Daniel keeps the standard text.

With 1,000 people tomorrow, AI drafts would hit that limit first. The database would hold: a copy is about 270 KB, and copies are capped at 1,500. Past the cap, copies unused for two days are deleted, and if there are none, new visitors are asked to come back later.

## One more week

1. **Watch a real agent use it for three mornings.** The limits are guesses until then, so this comes first.
2. **Log calls without typing**, from a phone's call log. Everything depends on that habit.
3. **Email Priya her first line every Monday**, so she doesn't have to open the app.
