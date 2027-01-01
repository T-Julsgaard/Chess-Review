# E396 · Agreement among three forecasts still allows harmful cuts

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Reject the cap.** Three scores pointing down reduced the average
error for beginners and intermediates. Requiring agreement prevented
1,423 harmful changes compared with a cap based only on game three.
It still pushed 609 displayed estimates that were already low or tied
even lower. The same three gaps cannot support a more cautious
monotone correction with both the required beginner gains and
individual protection on this sample.

## Comparing the last game with two earlier games

Use 10,000 general June fit players, grouped by the exact pregame
blitz rating in game three. Compare the current SF19 Moves only
estimate S with E315 direct B3 on game three. Single takes the
lower of S and B3. Three lowers S only when all three E315 scores
are lower, keeping the highest of those scores. This is a retrospective
strength comparison, with no change to how any move is assessed.

| Rating at game three | Players | S error | B3 error | Single error | Three error | Three cuts | Further cuts |
|---|---:|---:|---:|---:|---:|---:|---:|
| Below 800 | 63 | 532.0 | 400.4 | 355.8 | 414.5 | 30 | 0 |
| 800–999 | 363 | 425.9 | 295.1 | 266.4 | 324.2 | 164 | 0 |
| 1000–1399 | 2,902 | 326.7 | 202.1 | 199.6 | 229.7 | 1,309 | 15 |
| 1400–1799 | 4,118 | 233.2 | 168.4 | 202.4 | 178.8 | 1,707 | 154 |
| 1800–1999 | 1,496 | 250.7 | 243.2 | 300.1 | 253.4 | 581 | 187 |
| 2000–2499 | 1,058 | 322.8 | 350.0 | 412.3 | 365.3 | 406 | 253 |
| All | 10,000 | 281.3 | 214.7 | 241.7 | 231.2 | 4,197 | 609 |

Mean absolute error uses the displayed estimate and literal rating.
A further cut starts at or below that rating. The separate rounded
account check identified 202 cuts starting in the same display band,
including one at 800–999. That count can overlap with further cuts.
Before display rounding, 756 of 4,550 cuts lowered an already-low
or tied score. At 1800–1999 mean error increased on both scales.

The biggest misses below 800 barely moved. The number of overestimates
by at least 300 on the display fell from 43 to 42. The group also fell
short of 75 players for safety. Among separate supplements defined by
starting rating, all 26 changes below 800 and 164 at 800–999 helped.
Those players do not enter the main decision.

## Why reducing the size of the cuts cannot fix this family

Suppose a player has all three forecasts farther below S than another
player does. A rule that scales its cut up with each gap must cut at
least as much here. If this player's S is already too low, protecting
them blocks both cuts. Equal gaps count too. The relaxed check only
blocks the second cut when the first player's S is also at least as
high. Give every remaining person the best possible separate answer
using their true rating. Ignore the other constraints.

| Group and scale | Required gain | Best with no blocks | Best possible upper bound with gap protection | Also require S dominance |
|---|---:|---:|---:|---:|
| Below 800 raw | 65.4 | 117.0 | 48.2 | 48.2 |
| Below 800 displayed | 65.8 | 117.5 | 49.2 | 49.2 |
| 800–999 raw | 65.2 | 102.1 | 50.9 | 50.9 |
| 800–999 displayed | 65.4 | 101.8 | 51.2 | 51.2 |

The requirement is half of B3's improvement over S in that group.
Even these optimistic limits miss it. This rules out shrinking
the cap as a nondecreasing function of the three score gaps, with
or without a nondecreasing dependence on S. The result is specific
to these players, those inputs and the cap's maximum reduction.
An independent signal or a different model could change that limit.

## Verification

Two clean exports of `33c52c65` took 32 and 33 seconds in the
study stage and matched training receipts, input and result hashes.
The runs verified 31,335 games and 41,780 accounts including
supplements and reproduced the E383 first-game comparisons.
Five synthetic tests included exhaustive checks on a small discrete
case. The study reused archived predictions. No new searches,
held-out data, production edits or release recommendation.
