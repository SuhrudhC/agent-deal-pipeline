# Slipmat

For a real estate agent with thirty live deals, and the manager who has to ask how they are going. It says who to call today, and shows every neglected deal sliding away until somebody does.

**Track:** 2, Agent Deal Pipeline

## Start here

| | |
| --- | --- |
| **Live app** | https://agent-deal-pipeline-taupe.vercel.app (no login) |
| **Video walkthrough** | [Watch, 4 minutes](https://drive.google.com/file/d/1BPZ0NlWu-UnbPWh0ii6qVf0IqkeVEqin/view?usp=sharing) |
| **Decision log** | [DECISION_LOG.md](DECISION_LOG.md) |
| **AI log** | [AI_LOG.md](AI_LOG.md) |
| **AI interaction history** | [docs/log/ai-history](docs/log/ai-history) |
| **The rules, and their tests** | [src/domain](src/domain) and [tests/domain](tests/domain) |

## The problem

Daniel's deals do not slip because he lacks a board. They slip because nothing happens when he does nothing. A spreadsheet row looks the same on day 1 and day 12. Priya, his manager, only finds out by asking.

So silence is the thing this product measures. Every live deal has a dated next step, every stage has a limit on how long it can go quiet, and only reaching the seller resets the clock. Trying does not. Moving a card does not. Pushing the date does not.

## What I built

1. The front page says what it is for. **Press and hold** the picture: nobody calls, days pass, and the deals slide past the limit. Let go and they come back.
2. Press **Open as Daniel**. No sign up: you get your own copy, filled with invented people.
3. The first line says how many deals need him. The most urgent one is already open, with what to do about it. The rest are ranked below, each with its reason in words.
4. On the next deal press **Log a call**, tap what happened, press **Save**. A notice with Undo takes the row's place, and the deal's house climbs back up its strip.
5. Type "call her back Thursday" in the note and the next step moves to Thursday.
6. Open a deal. Its jobs are tabs: log a call, write a text, contract dates, move stage, change the next step. The app never sends anything. A text is ready at once, and the AI's own version replaces it 10 to 50 seconds later.
7. Press **Priya, manager** at the top. The first line is the answer: "The jam is at Offer out." Below it are what changed this week, money by certainty, deals flagged for three days with no action, and each stage's conversion and average stay. Stage and agent names open the deals behind the numbers.
8. As Priya, open a deal and ask a question. It lands in Daniel's morning and stays there until he answers.

**The picture** beside every page is a chart. Each strip is a stage and each cork house is a live deal. The further down it has slid, the longer the silence. The yellow line is the limit, and a pin means the deal needs someone. **Hold to look ahead** answers a question a list cannot: how many more deals pass the limit if nobody calls until Wednesday? Opening a deal flies the camera to its house, and scrolling the list points at each deal in turn.

## Key decisions

The full list is in [DECISION_LOG.md](DECISION_LOG.md). The top three:

1. **Only real contact resets the clock.** Three unanswered texts are a warning, not activity.
2. **A deal is a replay of its history.** Nothing is overwritten, so any action can be undone and Priya can read what happened without asking.
3. **Money is never added across certainty.** Signed, offered and asking prices are shown apart.

## Architecture

- **Next.js and TypeScript on Vercel.** Pages render on the server. Changes go through one server action.
- **Postgres on Neon** through Drizzle, with PGlite, a Postgres that runs in process, for local work and tests.
- **three.js** through react-three-fiber for the picture, and **anime.js** for the small demos and the rows that move. The 3D loads after the page works. On phones it sits below the list and loads only when scrolled near. Where 3D cannot run, a flat drawing or a still stands in.

```
src/domain   the rules. Pure functions: no database, no React, no clock
src/db       tables, and record.ts, the only place a deal can change
src/server   sessions, input checks, server actions, AI drafts
src/view     turns deals into what a screen shows
src/scene    the 3D strips, their cameras and light, holding, and the flat drawing
src/landing  the front page and its small demos
src/ui       lists and forms
src/styles   base, front page and app
src/seed     the demo's people and deals, written as histories
```

Cost at this scale: $0 a month on the free plans of Vercel and Neon.

## Running locally

Needs Node 22.18 or newer.

```bash
git clone https://github.com/SuhrudhC/agent-deal-pipeline.git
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
npm run test:e2e                                  # twelve flows, desktop and phone, and the 3D scene
```

- **Rules:** every stage gate, quiet limit, ranking and undo. Most were written by an agent that saw the plan and not the code.
- **Database:** double taps, stale forms, one visitor reaching another's data, cleanup.
- **Seed:** the demo is checked for all seven weekdays, because quiet days skip Sundays.
- **Drafts:** messages with wrong prices, wrong dates and leaked estimates must be stopped.

## AI usage

[AI_LOG.md](AI_LOG.md) is the one-page version. The exported AI interaction history is in [docs/log/ai-history](docs/log/ai-history). The raw notes, plan drafts and reviews are in [docs/log](docs/log).

## Known limitations

- The limits (2 quiet days for a lead, and so on) are judgment, not data. They live in one file, `src/domain/stages.ts`.
- **The front page explains the plain limit.** Inside the app, a deal whose next step is still ahead gets twice as long, and one whose seller asked for time is not counted. The list, the picture and the look ahead all use that one rule.
- There is no real login. Anyone with a copy's link can change that copy.
- You can be Daniel or Priya. The other agents exist so Priya has a team to read.
- Holidays count as working days.
- Contract dates start as suggestions and must be matched to the real contract by hand.
- The draft checker works on patterns. It is a safety net under Daniel's own reading, not a replacement for it.
- AI drafts come from a free model that is slow and takes 5 requests a minute. When it is busy, or its text fails a check, the standard text stays and says why.
- The demo holds 1,500 copies. When all of them were opened in the last two days, new visitors are asked to come back later, because the alternative is deleting somebody's live copy.

## Credits

Two sites shaped the look. [Cerebrium](https://cerebrium.ai/): ribbons in space that react when you press and hold, and light sheets that slide over them. [Oryzo by Lusion](https://oryzo.ai/): a coaster on a ruled cutting mat. Here the mat became five strips bent into ribbons, and holding means "nobody calls". Everything was built from scratch for this app. None of their code, text, logos, fonts or images are used.

Cork texture from [ambientCG](https://ambientcg.com), CC0. The strips and houses are made in code. Type is Host Grotesk.
