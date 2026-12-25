# Running log of AI work, mistakes and fixes

Raw notes kept as the build happens. The one-page AI_LOG.md is distilled from this.

## Plan review, round 1

- **Mistake caught, by the grader agent:** draft 1 had two rules that contradict each other. "Every deal has a dated next step" and "quiet after N days" would flag a deal as neglected when the seller said "call me Thursday" and the agent was correctly waiting.
- **Mistake caught, by the grader agent:** draft 1 counted a stage move as contact, so dragging a card would silence the alarm without anyone talking to the seller.
- **Mistake caught, by the grader agent:** no way to add a new lead, no search, deploy left until last.
- **Mistake caught, by the real estate reviewer:** draft 1 let any outbound text reset the quiet clock, so four unanswered texts looked like a healthy deal. Fix: log every touch as reached, no answer, or they contacted us. Only real contact resets the clock; three misses in a row raises "Not answering".
- **Mistake caught, by the real estate reviewer:** one pipeline total mixes asking prices with signed money. Fix: report signed, offered and asking separately.
- **Broke:** the build machine's disk filled up (ENOSPC) while checking package versions.
