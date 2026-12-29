# F028 · Separate single-game evidence from strength

2026-12-29. [E283](../experiments/E283-performance-review/RESULT.md)
follows [F027](F027-single-game-rating.md). **No joint improvement under
the registered release criteria.** The [frozen comparison](../experiments/E283-performance-review/results.json)
on 300 new, player-disjoint Lichess blitz games improved average
recorded-rating prediction by 50.11 [28.16, 72.76] SF19 and 56.59
[35.01, 77.84] SF18 with available timing. Brackets give 98.75% paired
intervals. Both also improved when times were masked. Both gave up some
average accuracy versus E282. Three of the four primary comparisons
crossed the 15-point upper-band harm limit. Only SF18 with observed
timing passed the measured gates. Short-game evidence remains insufficient.

The [D005](../datasets/D005-performance-review/README.md) upper group
contains 69 games with a side rated 2200+, including targeted games.
The models underpredicted those players by about 400 points on average.
All upper sides would have received strength estimates. Only six games
had a player rated 2500 or higher. No elite or bot-game inference follows.

Keep the separately tested clock-free path, bounded timing contribution
and method separation as research designs. Route unsupported comparisons
to direct evidence. The [prototype](../experiments/E283-performance-review/preview.html)
illustrates this behavior. It is not a validated user experience.

Do not promote. Require a new player-disjoint cohort with a broader
strong-player range and actual missing timestamps, and an independent
player comprehension test. E283 test roles are now development only.
The clean replay checks numerical reproduction, with the same observations.
