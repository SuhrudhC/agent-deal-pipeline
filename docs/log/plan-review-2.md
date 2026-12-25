# Plan review, round 2: engineering

Reviewer had not seen the plan being written. Accepted unless noted.

- Handled deals never left the morning list. Now they do, and come back if still past a limit.
- A mis-tapped "Reached" would have hidden a deal for days. Now the latest action can be undone.
- "Waiting" could be renewed weekly and hide silence forever. Now 7 days, once per contact.
- A reopened deal was instantly Quiet. Clocks restart on reopening.
- A passed closing date made every next step invalid. Rule relaxed once closing has passed.
- A new lead had no next step, breaking our own first rule. "First call" is created with it.
- Closing tomorrow ranked below every quiet lead. Now second.
- A deal that fell back to Negotiating still counted as signed money. Fixed.
- Neon's HTTP driver has no interactive transactions. Use `pg` in production.
- PGlite runs everything behind one lock, so it cannot prove two taps do not race. That test must run on Neon.
- Creating a workspace on page view would let crawlers fill the database. Now it takes a button press.
- **Not accepted:** dropping "+1 more" and per-agent counts (one line each), and demoting Not answering and Kept pushing to badges.
