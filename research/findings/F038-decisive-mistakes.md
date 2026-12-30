# F038 · After an early drop, the rest of the game matters

2026-12-30 · Reproduced · Hold both changes

[Interactive results](../experiments/E294-decisive-mistakes/report.html)
and [E294 report](../experiments/E294-decisive-mistakes/RESULT.md).
[Admission](../datasets/D014-beginner-triplets/admission.json)
and [selection](../datasets/D014-beginner-triplets/README.md)
cover 687 new August 2026 Lichess blitz games, three per focal
player, 59 of 229 starting below 800. Same engines and budget
as [E293](F037-strength-performance.md). Results give SF19 first.

**Game performance.** After a drop from ≥0.35 to ≤0.10 expected
points in the first 15 decisions, about 84% of games with at
least five decisions left offered a later opportunity to recover.
When a side stayed near defeat for at least five decisions and
never recovered, average rank rose by 32–37 percentile points
after the mistake. Reducing the weight of later near-lost
decisions brought that rise down to 13–17. The adjusted reference
also changed the starting rank. This pattern survived a limited
difficulty and rating match. It cannot prove how much credit is due.

Across 168 tactical comparisons, the net rate of clear leads for
the cleaner game rose 4.2 percentage points on both builds in Moves
only and 8.3 and 4.8 With rating. Only SF19 With rating had a
positive adjusted lower bound. It assigned the cleaner 800–999
game a bottom-fifth rank in 11 of 56 pairs, up from nine, missing
the safeguard. Below 800 neither SF19 method improved net ordering.
No performance candidate passed. Better detection of offered mates
did not extend to missed mates. The 63 local blinded blocks are
prepared. Independent human review is pending.

**Playing strength.** Requiring two signals across three games
reduced absolute error below 800 by 79 and 72 points, but the
estimates still ran 218 and 209 points high. Error rose at
1000–1399 by 10.2 and 6.0 points. Only SF18 met the exploratory
screen. No ordinary-traffic evidence or production approval.

Next, focus on sustained near-lost sequences and avoid penalizing
recoveries. Check the strength threshold against a continuous
alternative on separate data. Keep D014 closed.
