# F042 · Performance ordering improved, beginner peer ranks still fail

2026-12-30. [E298 results](../experiments/E298-performance-loss/RESULT.md)
and [interactive comparison](../experiments/E298-performance-loss/report.html).
Reproduced development evidence. No promotion.

A bounded centipawn component improved net separation on 1,179
same-player tactical contrasts. Moves only gained 5.34 / 10.60
percentage points on Stockfish 19 / 18 and met both registered
development checks. With rating gained 6.45 / 11.62 points overall.
It assigned the cleaner game to the bottom fifth more often below
800, five extra cases on SF19 and three on SF18 among 43 pairs.
Both exceeded the registered safety limit.

The new rule increased the number of games where the two engines
ranked play at least 20 percentile points apart from 201 to 450
in Moves only and 236 to 534 With rating, out of 6,645 games.
An automatic tactical comparison cannot establish human preference.
The new method is a candidate for independent confirmation only.
Require a separate stability check and address the harder beginner
peer comparison. Do not tune on closed tests.

The [strength study](F041-longer-history.md) addresses a different
question. Keep supplied profile ratings separate from single-game
performance. No automatic reductions, outreach or production changes.
