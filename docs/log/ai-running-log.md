# Running log of AI work, mistakes and fixes

Raw notes kept as the build happens. The one-page AI_LOG.md is distilled from this.

## Plan review, round 1

- **Mistake caught, by the grader agent:** draft 1 had two rules that contradict each other. "Every deal has a dated next step" and "quiet after N days" would flag a deal as neglected when the seller said "call me Thursday" and the agent was correctly waiting.
- **Mistake caught, by the grader agent:** draft 1 counted a stage move as contact, so dragging a card would silence the alarm without anyone talking to the seller.
- **Mistake caught, by the grader agent:** no way to add a new lead, no search, deploy left until last.
- **Mistake caught, by the real estate reviewer:** draft 1 let any outbound text reset the quiet clock, so four unanswered texts looked like a healthy deal. Fix: log every touch as reached, no answer, or they contacted us. Only real contact resets the clock; three misses in a row raises "Not answering".
- **Mistake caught, by the real estate reviewer:** one pipeline total mixes asking prices with signed money. Fix: report signed, offered and asking separately.
- **Broke:** the build machine's disk filled up (ENOSPC) while checking package versions.

## Build

- **Mistake caught, by our own deploy check:** the obvious address, agent-deal-pipeline.vercel.app, returned 200 but the page title was "Closer". It is a stranger's app. Checking only the status code would have put the wrong link in the submission. Real address: agent-deal-pipeline-taupe.vercel.app.
- **Broke:** Vercel could not connect the private GitHub repo. Deploying from the command line instead.
- **Mistakes caught, by the engineering reviewer:** see plan-review-2.md. The worst two: a mis-tapped "Reached" silently hid a deal, and a passed closing date left Daniel with no valid next step.
- **Mistake caught, by the AI on its own draft:** the undo event used `seq` for both its own number and the event it undoes, so an undo would have cancelled itself. Split into `seq` and `target`.
- **Check on the checks:** the seed tests passed first time, so two stories were broken on purpose (a missing offer price, a late item made not late). The tests caught both. Restored.
- **Independence:** rule tests are written by an agent that sees the plan and the type names, never the rule code.
- **Bug caught, by the independent test writer:** 244 tests from the plan, 243 passed. The failure was real: bringing a closing date forward left the next step dated after it. It also listed 17 places where the plan was vague. The ones that mattered are now under "Settled details" in PLAN.md.
- **Design:** an agent opened five award-winning sites and proposed adapting Oryzo by Lusion (a cork coaster on a ruled cutting mat). We took the idea of a measured mat with a real edge, and made the ruler the silence limit. No code, copy, logo or fonts were taken.
- **Looked and fixed:** the first 3D render had a small table with dead space, colliding labels, stretched lettering and flat light. Found by looking at screenshots, not by any test.
- **Broke:** end-to-end tests hung for three minutes because several copies of Chrome launched at once. Switched to Playwright's own browser with two workers: 12 seconds.

## After the first complete build

- **Rejected by the owner:** "the ui is very basic... it doesnt seem like you did that." True. The first mat borrowed Oryzo's idea and none of its craft. Rebuilt as one full-screen photographic scene: scanned oak and cork, a printed mat, patterned window light, depth of field, scroll-driven landing page. Colours were tuned by comparing screenshots with the original.
- **Code review, high severity, all fixed with tests where a test can show it:** a corrected form reused the id of a lost attempt and was ignored; a dropped idle database connection could crash the process; fields typed for one stage travelled to another; contract terms survived a move back; the draft checker had bypasses and false alarms.
- **Graded as a first-time user, 63/100.** Worst findings: the template pasted Daniel's note to the seller, the top deal could not be fixed from its row, counts did not add up, Priya could not open the deals behind a number, "$150k" was silently lost. All fixed.
- **Proven on the live site:** ten identical saves at once stored once on Neon. A note and a handled deal survived a redeploy.
- **Measured on the live site:** landing scene ready in 1.1 s, a new demo copy opens in 0.35 s, 1.3 MB in total. About 11 ms a frame on the build laptop.
- **Second neutral round, on the rebuilt version.** Rubric grader: 84/100, up from 63. Worst new finding: "Send our offer: 3 days overdue" could not be done without also fixing the overdue step. Code reviewer: 11 findings, most reproduced, including a "Saved" message after Undo and "290,500" passing as 290,000. Art director, comparing with Oryzo: no longer basic, but the mat was too green, the cork too flat, the mood never changed, and phones lost the idea. All fixed, except two choices: the list stays above the picture on phones, and the repository stays private.
- **Mistake caught by looking:** rounding the cork turned its hollow into a triangle, and a shade behind the landing text made the page scroll sideways. All tests passed both times.

## The clearer, livelier version

- **Owner's honest opinion of the photographic desk:** good looking, but "the app doesnt make it clear what to do and what our app's goal is". Asked for a clearer interface merged with Cerebrium's press-and-hold scene, three.js and anime.js, more motion on scroll, and several rounds of iteration.
- **What changed:** the mat was cut into five strips and bent into ribbons. Holding means nobody calls. The front page states the goal, shows four jobs as small working demos, teaches the picture, and lets you drag the days to feel the limits. In the app the first deal is already open, a deal's jobs are tabs, and holding is a forecast.
- **Mistakes caught by looking at screenshots, while tests passed:** headline unreadable over the strips; phone finale almost black because the fog did not follow the camera; stage names colliding; a guide that said "call the first one" when the first job was paperwork; empty circles that looked like tick boxes; a caption claiming "everything else is moving" that the data did not support; fine print in the wrong colour on paper; a scrollbar baked into the fallback stills.
- **Neutral code and rubric review of the new version, 15 findings, all fixed.** The worst: the picture and the list used different silence limits, so a house could be "past the limit" while the list said the deal was fine. Both now use one rule, and a test checks every demo deal, today and four days ahead. Also: on phones the 3D disappeared for good after any resize, and without 3D half the desktop screen was blank.
- **Neutral first visit, 12 findings, all fixed.** It could finish every task. The worst: the headline said "stuck at Offer out" and the picture did not show which deals; ticking off the first job did not count as done; "Press and hold to stop calling" read like hanging up a phone.
- **Mistake caught by measuring:** the phone front page sat 40px too low, because a style for the app also matched the landing page. Every screenshot had shown it and nobody had asked why.
- **Mistake of my own:** a test server and the development server were pointed at the same local database folder, and one failed to start. Local demo data only. The test server now gets its own folder.
- **A flaky test that was right.** The 3D test sometimes missed "You called." First explanation: slow rendering. The timings said otherwise: on a slow device the message could be hidden before it was ever drawn. Fixed in the app, then a race in the test itself was fixed too.

## Turning on AI drafts

- **Broke:** drafts were off in production. The log gave two reasons in turn: no card on the account, then "Free tier users do not have access to this model". The owner chose Recursive's free Flint v1.1.
- **Mistake avoided by testing before switching:** changing only the model name would have failed every time. With our eight rules Flint thought for more than 58 seconds and wrote nothing, and the app gave up after 8. Its reasoning showed it debating whether each word counted as an added fact.
- **What changed:** one loose sentence instead of the rules, because `draftProblems` already enforces them. The standard text appears at once and the AI's replaces it later. It has its own endpoint, because server actions run one at a time and a slow draft would have blocked logging a call.
- **Mistakes caught by reading real drafts:** "I'm at 5139 Elm St", "Daniel here, your agent", and a list of three options. The checker had passed the first two. Both now have a rule and a test. A note holding our own estimates is no longer sent to the model.
- **Result:** four of four usable, in 9 to 36 seconds.
- **Mistake caught by rehearsing the demo on the live site:** Flint wrote "this week", which nobody had agreed to. The checker stopped it, and then the screen said "the AI is not available", which was not true. It now says what was stopped and why.
