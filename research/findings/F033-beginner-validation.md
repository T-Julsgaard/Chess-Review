# F033 · Beginner coverage helps, with a measurable tradeoff

2026-12-30 · [E289](../experiments/E289-beginner-validation/RESULT.md)

Moving from 216 to 1,719 training sides below 800 strengthened a
bounded correction to the E284 Moves only model. Across two games
each from 65 new players below 800, the larger fit cut mean absolute
error versus E284 by 68 points on SF19 and 59 on SF18. Mean signed
bias remained about 154 and 146 points high. The same correction made
ordinary and 1000–1799 estimates worse on both builds, exceeding all
four harm limits. A biased training mix can hide these costs. Preserve
separate representative and targeted samples in future studies.

For known ratings, taking the closest 180 peers gave no reliable gain.
Below 800 even this local reference often needed distant ratings.
Improve the reference pool before tuning another weighting formula.

The earlier [performance finding](F032-performance-tails.md) survives
as a statement about agreement with a second engine on selected wins
and losses. It could not be generalized to an independent material
criterion in games with the same result. None of five comparisons
cleared the new test. Immediate material is only one part of quality.
The [blind review protocol](../experiments/E289-beginner-validation/human.md)
and [practice block](../experiments/E289-beginner-validation/demo.html)
are ready for review. Human usefulness remains unmeasured.

Keep both changes out of production. D009 is exposed, D010 is
training-only and revised models need new players.
