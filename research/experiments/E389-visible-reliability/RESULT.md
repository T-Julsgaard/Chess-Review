# E389 · Hiding unreliable Moves only numbers

**Stop before fitting.** Of 63 general players below 800, only 12
received a displayed estimate within 200 points of their recorded
pregame rating. Even if we knew exactly which 12, showing 30 estimates
would give at best 40% within tolerance. The [plan](plan.md) required
21 hits among 30. The sample also falls short of 75 players for a
beginner safety conclusion. These are limits on this sample.

## One game per player, June fit

S uses the current Moves only formula with SF19 evidence. B uses the
earlier E315 research model for comparison. Each hit uses the displayed
estimate rounded to 50 against the exact recorded rating. The last two
columns give the largest number of S estimates that could be shown
at 70% hits with perfect knowledge and the required minimum shown.

| Recorded blitz rating | Players | S hits | B hits | S maximum | Minimum |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | 12 | 9 | 17 | 30 |
| 800–999 | 358 | 77 | 139 | 110 | 72 |
| 1000–1399 | 2,903 | 998 | 1,631 | 1,425 | 581 |
| 1400–1799 | 4,159 | 2,074 | 2,770 | 2,962 | 832 |
| 1800–1999 | 1,477 | 733 | 678 | 1,047 | 296 |
| 2000–2499 | 1,040 | 380 | 225 | 542 | 208 |
| Below 2000 combined | 8,960 | 3,894 | 5,227 | 5,561 | 2,240 |
| All combined | 10,000 | 4,274 | 5,452 | 6,103 | 2,500 |

The combined maxima sum each band's integer limit. They cannot
override a failed band. The 30-display minimum matters. At 20% alone
we would need only 13 displays below 800. At 50% the ceiling is
12 of 32. Feasible counts in other bands give no usable selection rule.

Below 800, 49 missed high by more than 200 and two missed low.
Using the unrounded S estimate gives 13 hits. Comparing the displayed
number to a rounded account rating also gives 13. Neither changes
the decision. B reduces mean absolute error from 525 to 388 here
while producing three fewer hits. A lower average error alone would
miss that loss.

Outside the decision sample, S had 14 hits in 76 additional players
below 800 and 79 in 369 at 800–999. B had 11 and 129 respectively.
These targeted samples stay separate. This measures agreement with a
recorded rating. It cannot say whether someone played exceptionally.

## Reproduction

Two independent clean exports of `9e4592c3` reproduced E383 and
matched [results](train-results.json), the [receipt](train-receipt.json)
and source and input hashes in the [main](train.json) and
[repeat](train-replay.json) records. Both stopped before fitting.
No new games, searches, holdout access or extension edits.
