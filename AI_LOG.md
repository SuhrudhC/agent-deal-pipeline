# AI log

## Tools

- **Claude Code (Claude Opus 5.6)** wrote the plan, the code, the tests, the first draft of these documents and the script for the video. It also drove the live site for the screen recording. The voice and face are mine.
- **ChatGPT** for a long conversation about ideas for Track 2, and what would make it useful.
- **Separate Claude agents**, started fresh so they had no stake in the work: a rubric grader, a real estate operator, an engineer, a test writer, a design researcher, code reviewers and first-time users.
- **Flint v1.1 by Recursive**, a free model, inside the product, for follow-up drafts.

## Three prompts that mattered

1. **The opening brief.** "Read through and analyze EVERY file in this github link", then plan, then "have agents review your work from a neutral perspective to ensure that it isn't faltering from the directions or the rubric." This set the order: plan, attack the plan, then build. Three reviews produced three drafts before any screen was built.
2. **The design instruction.** "Find one UNIQUE and really very interesting UI online, and imitate it, obviously overlaying our features into it." An agent opened five award-winning sites and proposed Oryzo by Lusion, a coaster on a ruled cutting mat. The ruler became the silence limit. The first result kept the idea and lost the craft, and I said so: "the ui is very basic." Later I pointed it at Cerebrium, where holding the background makes ribbons move. In Slipmat that hold came to mean "nobody calls". No code, text, logos or fonts were taken from either.
3. **The test writer's instruction.** "When a test fails, decide from the SPEC whether the test is wrong. If the test is right, LEAVE IT FAILING and report it." It was given the plan and the function names, and told not to open the code. It wrote 244 tests, and one failure was a real bug.

## Where the AI was wrong

- **Four unanswered texts looked like a healthy deal.** The first plan reset the clock on any outgoing message. The real estate reviewer caught it. Now only reaching the seller counts.
- **A mis-tapped "Reached" would have hidden a deal for days.** The engineer caught it. That is why everything can be undone.
- **The interface was called finished twice and was not.** All tests passed both times. I said the first was "very basic", and that the second "doesnt make it clear what to do and what our app's goal is". No test can see either.
- **The picture disagreed with the list.** Houses slid past a limit that the list doubles for deals with a plan, so the two could contradict each other. A fresh reviewer proved it with the app's own rules. Now one rule feeds both, and a test compares them.
- **The draft checker had holes.** A reviewer got "up to 290", "315 thou" and "14 January" past it, and "say the lien is cleared" went straight into a message to the seller. The template no longer repeats Daniel's note, and any number the record cannot explain stops an AI draft.
- **The product's own AI wrote something false.** In a trial, Flint wrote "Daniel here, your agent for the house". Daniel works for the buyer. The checker let it through, and reading the real output caught it. The request now says who Daniel is, and the checker stops that claim.

## How the work was verified

- Tests written from the plan by an agent that never saw the code.
- The demo's own data is replayed through the app's rules, for a visitor arriving on each day of the week. Those tests passed first time, so two stories were broken on purpose to prove the tests could fail.
- AI drafts are checked by ordinary code, not by another AI. Prices, dates and addresses must match the record, and our estimates are never sent to the model. The checker is tested with messages that are wrong on purpose.
- The main flows run in a real browser at desktop and phone size.
- On the live site, ten identical saves sent at once were stored once, and a note written before a redeploy was still there after it.

## What I did without AI

**What I decided.** The direction of the interface. I wanted it simple but intentional: interactive, without cheap gimmicks to lure people in, and always clear about what matters most. Putting priorities first is something I've tried to do in my own life. I turned down the first two versions. I found Cerebrium's site myself and decided it would work well with Oryzo's, which a research agent had proposed.

**What I checked.** I went through the whole workflow with my own eyes, and the visuals too. A good site has to work, but it also needs the small touches that make it feel premium. AI can't decide what truly looks good, so I made those calls.

**Where the idea came from.** I read through ChatGPT's answers, kept iterating on my own idea, and settled on something that could help a person or a company see what they are losing track of.

**What I wouldn't trust AI to do on a team.** Frontend design or coming up with ideas on its own. Without careful prompting and iteration it makes generic interfaces. It works well with a person, improving one design in one direction. I also wouldn't let it build and test its own ideas without supervision, because they can easily conflict with other code.

## Full history

**ChatGPT:** _link to be added_

**Claude Code:** Every message and what the AI answered, with personal details removed: [docs/log/ai-history](docs/log/ai-history). Raw notes kept during the build: [docs/log/ai-running-log.md](docs/log/ai-running-log.md). Plan drafts and reviews: [docs/log](docs/log).
