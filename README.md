# Slipmat

For a real estate agent with thirty live deals, and the manager who has to ask how they are going. It shows who needs a call today, and slides neglected deals toward the edge of the table until somebody does.

**Live URL:** https://agent-deal-pipeline-taupe.vercel.app
**Track:** 2, Agent Deal Pipeline
**Video walkthrough:** _to be added by the owner_

## The problem

Daniel's deals do not slip because he lacks a board. They slip because nothing happens when he does nothing. A spreadsheet row looks the same on day 1 and day 12. Priya, his manager, only finds out by asking.

So silence is the thing this product measures. Every live deal has a dated next step, every stage has a limit on how long it can go quiet, and only reaching the seller resets the clock. Trying does not. Moving a card does not. Pushing the date does not.

## What I built

1. Press **Open as Daniel**. No sign up: you get your own copy, filled with invented people.
2. The first line says how many deals need him. The list below is ranked, with the reason in words.
3. Press **Log it**, tap what happened, press **Save**. A notice with Undo takes the row's place, and the deal's house slides back up the mat. The top deal is different: a call cannot fix a late title, so its button is **Fix it**.
4. Type "call her back Thursday" in the note and the next step moves to Thursday.
5. Open a deal for its story, contract dates, stage moves and a drafted text message. The app never sends anything.
6. Press **Switch to Priya**. The first line is the answer: "The jam is at Offer out." Below it are what changed this week, money by certainty, deals flagged for three days with no action, and each stage's conversion and average stay. Stage and agent names open the deals behind the numbers.
7. As Priya, open a deal and ask a question. It lands in Daniel's morning and stays there until he answers.

**The desk** behind every page is a chart. Each cork house is a live deal. Across is the stage. Down is how much of the silence limit is used. The mat ends at 100%, so a house on bare wood is past its limit. Opening a deal flies the camera to its house.

## Key decisions

The full list is in [DECISION_LOG.md](DECISION_LOG.md). The top three:

1. **Only real contact resets the clock.** Three unanswered texts are a warning, not activity.
2. **A deal is a replay of its history.** Nothing is overwritten, so any action can be undone and Priya can read what happened without asking.
3. **Money is never added across certainty.** Signed, offered and asking prices are shown apart.

## Architecture

- **Next.js and TypeScript on Vercel.** Pages render on the server. Changes go through one server action.
- **Postgres on Neon** through Drizzle, with PGlite, a Postgres that runs in process, for local work and tests.
- **three.js** through react-three-fiber for the mat. It loads after the page works. On phones it is a picture below the list, loaded only when scrolled near. Where 3D cannot run, a flat drawing or a photo stands in.

```
src/domain   the rules. Pure functions: no database, no React, no clock
src/db       tables, and record.ts, the only place a deal can change
src/server   sessions, input checks, server actions, AI drafts
src/view     turns deals into what a screen shows
src/desk     the 3D desk, its cameras and light, and the flat drawing
src/ui       lists and forms
src/seed     the demo's people and deals, written as histories
```

Cost at this scale: $0 a month on the free plans of Vercel and Neon.

## Running locally

Needs Node 22.18 or newer.

```bash
git clone https://github.com/SuhrudhC/agent-deal-pipeline.git   # private: ask the owner for access
cd agent-deal-pipeline
npm install
npm run dev
```

Open http://localhost:3000. No database or keys are needed: data is kept in `.pglite/`. Delete that folder to start over.

| Variable | Needed | For |
| --- | --- | --- |
| `DATABASE_URL` | in production | Postgres connection |
| `DATABASE_URL_UNPOOLED` | optional | direct connection for migrations |
| `AI_GATEWAY_API_KEY` | optional | AI drafts outside Vercel. Without AI, drafts come from a labelled template |

To deploy: `vercel link`, `vercel integration add neon`, `vercel deploy --prod`. Migrations run during the production build.

## Tests

```bash
npm test                                          # rules, database, seed data
npx playwright install chromium --only-shell      # once
npm run test:e2e                                  # eight flows, desktop and phone, and the 3D desk
```

- **Rules:** every stage gate, quiet limit, ranking and undo. Most were written by an agent that saw the plan and not the code.
- **Database:** double taps, stale forms, one visitor reaching another's data, cleanup.
- **Seed:** the demo is checked for all seven weekdays, because quiet days skip Sundays.
- **Drafts:** messages with wrong prices, wrong dates and leaked estimates must be stopped.

## AI usage

[AI_LOG.md](AI_LOG.md) is the one-page version. The raw notes, plan drafts and reviews are in [docs/log](docs/log).

## Known limitations

- The limits (2 quiet days for a lead, and so on) are judgment, not data. They live in one file, `src/domain/stages.ts`.
- **The mat and the list use the limit differently.** The mat shows quiet days against the plain limit. The list allows twice that while a next step is still ahead, because a deal with a plan is not neglected. So a house can sit on the wood without a flag.
- There is no real login. Anyone with a copy's link can change that copy.
- You can be Daniel or Priya. The other agents exist so Priya has a team to read.
- Holidays count as working days.
- Contract dates start as suggestions and must be matched to the real contract by hand.
- The draft checker works on patterns. It is a safety net under Daniel's own reading, not a replacement for it.
- The demo holds 1,500 copies. When all of them were opened in the last two days, new visitors are asked to come back later, because the alternative is deleting somebody's live copy.

## Credits

The look is modelled on [Oryzo by Lusion](https://oryzo.ai/), a site for a cork coaster: one photographed desk, a ruled cutting mat, window light and very large cream type. The scene was rebuilt from scratch for this app. None of their code, text, logo, fonts or images are used.

All under CC0: oak veneer, tape measure and spectacles from [Poly Haven](https://polyhaven.com), cork from [ambientCG](https://ambientcg.com). The mat, houses, pencil, pen, knife, eraser and clips are made in code. Type is Schibsted Grotesk and DM Mono.
