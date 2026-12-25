# Decision log

## The user and the problem

Daniel is a real estate agent with about thirty live deals spread over a spreadsheet, texts and sticky notes. Priya manages him and cannot see where anything stands without asking. Success is Daniel knowing his day before his coffee cools, and Priya not needing the meeting.

## Five decisions

1. **Product: silence is measured, and only contact resets it.**
   Options: days since last edit; days since last activity; days since we actually reached the seller.
   Why: the first two let a deal look healthy after four unanswered texts or a dragged card. The third is what loses deals.

2. **Product: the list comes first and the picture comes second.**
   Options: a 3D board as the home screen; a kanban board; a ranked list with the picture beside it.
   Why: Daniel needs an answer in 30 seconds, on a phone, in a car. The most urgent deal is already open, so the first screen is also the first job. The picture earns its place by showing what a list cannot: how far every deal has drifted, and, while you hold it, how many more will pass the limit if nobody calls. Positions are data and never adjusted for looks.

3. **Product: signed, offered and asking money stay apart.**
   Options: one pipeline total; weighted by stage; three numbers.
   Why: one total mixes hopes with contracts. Weights would be invented.

4. **Technical: a deal is a replay of its events.**
   Options: update the row; update the row and keep a log beside it; store events and derive the row in the same transaction.
   Why: undo, the history page, conversion and "nobody has acted for three days" all come from the same record and cannot disagree. A deal has tens of events, so replaying costs nothing.

5. **Hosting: Vercel and Neon, with a private copy per visitor.**
   Options: one shared demo; a login; a copy per visitor.
   Why: a shared demo is wrecked by the first curious visitor, and a login is a wall. Copies are dated from the day you arrive, so the demo never goes stale.

## Assumptions

- **The quiet limits.** Lead 2 working days, Evaluating 3, Offer out 2, Negotiating 2, Under contract 5, then 2 in the final week. I found no good benchmark for calling back after an offer. If they are wrong, one file changes. While a next step is still ahead, the list waits for twice the limit before calling a deal quiet, because it has a plan.
- **Agents work Monday to Saturday.** If not, one function changes.
- **Daniel buys homes from owners for investors.** If he mainly listed homes for sale, the stages and the draft checker would change.
- **Repair and resale figures are estimates.** They are labelled that way and never reach a seller.
- **Every seller here is invented.** The free model makes no promise about training on what it is sent. With real sellers I would pay for one that does.

**Seed data.** The 30 supplied properties are Daniel's deals. I invented the sellers, stages, dates and notes. The five marked Pending are under contract, and two whose repairs cost more than the deal is worth fell apart. I added 31 generated deals: live ones for two other agents, and finished ones for all three so conversion means something. Phone numbers use the 555-01xx range reserved for fiction.

## What I cut

- **Reassigning deals.** The brief asks that Priya can see, not that she can manage. She can ask a question instead.
- **Sending messages.** A wrong text to a seller cannot be undone. Daniel sends from his own phone.
- **Reminders and calendar sync.** They need accounts and permissions that a 24 hour demo cannot earn.

## What broke

- **The wrong website.** The address I expected returned a healthy page. Its title was "Closer". It was a stranger's app. Checking only the status code would have put it in the submission.
- **A date nobody could satisfy.** Moving a closing earlier left the next step after it. Independent tests written from the plan found it.
- **A full disk** stopped work until space was freed.
- **The free AI model was too slow to wait for.** Given our list of rules it argued with itself for a minute and wrote nothing. A one-line request works in 10 to 50 seconds, because code already checks the rules. A standard text now appears at once and the AI's version replaces it later, unless Daniel has started typing.
- **Retries could swallow a correction.** After a lost reply, fixing the form and pressing Save again reused the first attempt's id, so the server answered "already saved" and dropped the fix. A reviewer found it. The id is now tied to what is sent.
- **The interface was wrong twice.** The first was plain. The second was a handsome 3D desk that did not say what the app was for. The third starts from the sentence "Never lose a deal to silence" and makes the picture act it out.

## Hosting and cost

Vercel Hobby and Neon Free: $0 a month. AI drafts use a free model, limited to 5 a minute for everyone together, 20 a day per visitor and 500 a day in all. Past that, Daniel keeps the standard text.

If 1,000 people came tomorrow, storage would hold: a copy measures about 270 KB, and copies are capped at 1,500, which is about 400 MB. The cap is what would break first. Past it, copies unused for two days are deleted to make room. If every copy is that recent, new visitors are asked to come back later. After that comes Neon's monthly compute allowance.

## One more week

1. **Watch a real agent use it for three mornings.** The limits are guesses until then.
2. **Get calls in without typing**, from a phone's call log or a forwarded text. Logging is the habit this depends on.
3. **A Monday email to Priya** with the same first line as her page, so she does not have to open it.
