# Project memory

Working memory for this build. Read this first, then `docs/PLAN.md`. Update it whenever a decision changes.
Source brief: https://github.com/manpow/intern-build-challenge (all 12 files read 2026-12-25; copies in `docs/challenge/`).

## What this is

New Western software development intern build challenge. **Track 2, Agent Deal Pipeline** (`docs/challenge/tracks/02-agent-pipeline.md` is the governing file).

- **Daniel** is a real estate agent working with investors, with about 30 live deals in a spreadsheet, texts and sticky notes. Deals slip and follow-ups get missed.
- **Priya** is his manager. She cannot see where anything stands without asking.
- **The whole brief:** "Build something that keeps Daniel's deals from slipping, and lets Priya see the pipeline without a status meeting."
- **Great looks like:** Daniel opens it with coffee and knows his day in 30 seconds. Nothing falls through the cracks quietly. Priya stops asking because the product already answered.

## How it is scored (100)

| Points | Area | What they said |
| --- | --- | --- |
| 25 | Concept grasp | Understand user and problem, logic correct, assumptions stated plainly |
| 25 | AI creativity and verification | AI did more than write code. Iterated. Caught mistakes instead of shipping them |
| 20 | Independence and shipping | Chose a host, wired DB and env vars, deployed, fixed what broke |
| 15 | Product judgment | Right 20 percent. Core flow obvious in 30 seconds |
| 15 | Code quality | Readable, structured, tested. Not gold-plated |

"A smaller product with clear thinking beats a bigger product nobody can explain."

## Floor, every track

- [x] Deployed URL that works on click, no login wall
- [x] One core flow end to end
- [x] Real persistence: survives refresh and redeploy
- [x] Usable mobile layout
- [x] Tests for core logic
- [ ] Public or shared repo, README a stranger can follow
- [ ] AI interaction history and one-page AI log (done except the owner's section)
- [x] One-page decision log
- [ ] 3 to 5 minute video walkthrough (**owner must record**)

## Floor, Track 2

- [x] Daniel sees all his deals, organized by stage
- [x] Daniel can move a deal forward, add a note, set a next step with a date. It persists
- [x] Deals needing attention are visibly different
- [x] Priya sees counts and value by stage, and where deals are stuck
- [x] Stage-transition or staleness rules are tested

## Go-further ideas (owner wants all of them, done with judgment)

- [x] Morning brief: follow-ups today, overdue, closing this week
- [x] Conversion between stages, average days in stage
- [x] Activity timeline per deal
- [x] Search and filters a busy agent would use
- [x] AI-drafted follow-ups that Daniel reviews before sending

## Open questions the brief wants decided and written down

Stages, staleness by stage, what Daniel sees first, what Priya needs. Also from the concepts: what moves a deal backward, what ends it, what else differs by role, history that answers without Daniel.

## Owner's instructions

1. Fit the rubric exactly, including the go-further ideas.
2. Plan, then have several neutral agents scrutinise the plan.
3. Then agents research award-level UIs (awwwards and similar). Pick ONE unusual site and imitate its design language with our features in it. 3D, motion, nothing generic. Use the impeccable and frontend-design skills.
4. Neutral agents review during development too.
5. After it is combined, another agent round against the rubric. Build whatever is missing.
6. The owner reviews only after all of that.

Unique, easy to follow, high-level abstraction, truly impactful.

7. (2026-12-25) Clarity beats spectacle: the goal, where to go and what to do must be obvious. Still beautiful, with motion, never basic.
8. (2026-12-25) The GitHub repo is **private**. The app is deployed **publicly** on Vercel.

## Rules of the challenge

24 hours from start, 4 to 6 focused hours. Any AI, stack or host. Synthetic data only. If the data is extended, say how in the decision log. Seed data is `data/properties.json` (30 properties), to be turned into deals with invented sellers, stages, dates and notes, including stale, overdue and fallen-apart deals. ARV, repairs and rent are estimates and must be shown as estimates.

## Only the owner can do these

Name, email, resume or LinkedIn, video recording, start and end time, hours worked, and the "What I did without AI" section of the AI log. Never invent these.
Also: **invite the reviewers to the private repo** (the brief requires "public or shared").

## Environment

Node 24, Vercel CLI logged in, `gh` logged in, no LLM key in the environment.

- Public URL: https://agent-deal-pipeline-taupe.vercel.app. `agent-deal-pipeline.vercel.app` is **someone else's app**. The other two aliases ask for a Vercel login.
- Database: Neon `slipmat-db`, free plan, connected to production only. Migrations run in `vercel-build`.
- Vercel could not see the private repo, so deploy with `vercel deploy --prod` until the owner grants access.
- AI drafts: `recursive/flint-v1.1`, the owner's choice because it is free. A card is on file. Claude Haiku needs bought credit. Flint overthinks lists of rules, so keep `draftPrompt` to one loose line. To try it locally: `vercel env run -- node script.mjs`.
 Other projects on this machine (and their credentials) are off limits.

## Status log

- 2026-12-25: brief read, memory written, plan drafted.
- 2026-12-25: rubric and real estate reviews folded into plan draft 2. Engineering review still to run. Private repo created.
- 2026-12-25: engineering review folded into plan draft 3. Skeleton deployed and public. Core rules written.
- 2026-12-25: product named Slipmat. Daniel, Priya, deal page, search, drafts and the mat all work locally. Tests: `npm test`, `npm run test:e2e`. README, decision log and AI log drafted. Code review and rubric review running.
- 2026-12-25: Neon live. Owner rejected the first interface as basic. Rebuilt in `src/desk` as a full recreation of Oryzo's desk (oryzo.ai) around our data. Both reviews fixed. Persistence across a redeploy and ten parallel saves proven on the live site.
- three is pinned to 0.187 because `postprocessing` needs it below 0.188.
- 2026-12-25: second neutral round: 84/100, up from 63. Its product, code and design findings are fixed, not re-graded. Browser tests now run the daily flows without 3D, plus one test of the 3D desk.
- 2026-12-25: owner's review of the desk: good looking, but unclear what to do and what the app is for. Asked to merge it with cerebrium.ai (hold the background and it moves), using three.js and anime.js, with more motion on scroll and much more clarity. Rebuilt: `src/scene` (strips), `src/landing`, `src/styles`. Rules of the new design are in DESIGN.md. `src/desk` is gone (git history has it).
- 2026-12-25: AI drafts on with Flint. Decision log redrafted. The owner's "without AI" answers are in AI_LOG.md. The demo is recorded from the live site by `submission/video/record.mjs` (not in git). The owner records camera and voice at localhost:3300 (`studio.mjs`), then `finish.mjs` joins them.
- **Next:** the owner's recording, the ChatGPT share link (AI_LOG.md), the video link (README.md), repo access for reviewers, a last history export, submit.
