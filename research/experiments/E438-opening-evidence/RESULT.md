# E438 · Opening coverage was broad but shallow

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Reject the opening adjustment.** Below 2000, using the player's
opening choices saved 0.030 raw rating points on average, well below
the two required. Using the opposite side's choices as a control
saved 0.276. The displayed estimate worsened by 0.144 points with
the player's choices. Neither rank model qualified.

## What was measurable?

We compared early moves from the same legal position, including
transpositions, across three games for each of 10,000 general June
players. Each reference counted a given person once per position.
At least 15 beginners and 15 intermediate players had to reach the
position outside the held folds. The proposed correction required
support in at least two games. Otherwise it left rank R unchanged.

| Target rating | Supported players | Supported own moves | Available own moves |
|---|---:|---:|---:|
| Below 800 | 63 / 63 | 284 | 1,888 |
| 800–999 | 358 / 363 | 1,780 | 10,862 |
| 1000–1399 | 2,887 / 2,902 | 13,910 | 86,926 |
| 1400–1799 | 4,092 / 4,118 | 18,509 | 123,429 |
| 1800–1999 | 1,488 / 1,496 | 6,207 | 44,849 |
| 2000–2499 | 1,051 / 1,058 | 4,178 | 31,724 |
| All | 9,939 / 10,000 | 44,868 | 299,678 |

The five final reference tables covered just 17–23 own positions
each. Of 44,868 supported choices, 109 were unseen moves in a known
position. **None came after ply eight**, despite checking 20 plies
per game. That leaves an average 1.50 choices per game. Combining
three games improved the opportunity to observe common choices but
failed to reach deeper than the [E388](../E388-opening-signal/RESULT.md)
four-move window. The opponent control supported 9,448 players.

## Does this improve estimates?

Gains reduce average absolute error relative to the original timed
[E414 rank](../E414-single-player-rank/RESULT.md). The target is the
exact pregame blitz rating before game three. Both fitted corrections
use the same players for evaluation, including all fallbacks. Each
correction was centered using B, H and R on other players. The actual
own and opposite moves never enter the same correction.

| Target rating | Own raw gain [95% limits] | Opposite raw gain | Own display gain | Displays better / worse | Unsafe cuts vs R |
|---|---:|---:|---:|---:|---:|
| Below 800 | +0.61 [−1.35, +2.84] | +1.22 | +0.79 | 5 / 4 | 0 |
| 800–999 | +0.36 [−0.38, +1.15] | +0.97 | +1.26 | 21 / 11 | 0 |
| 1000–1399 | +0.36 [+0.04, +0.69] | +0.36 | +0.13 | 184 / 174 | 25 |
| 1400–1799 | −0.10 [−0.37, +0.18] | +0.18 | −0.28 | 279 / 293 | 220 |
| 1800–1999 | −0.37 [−0.87, +0.14] | +0.17 | −0.69 | 99 / 121 | 116 |
| 2000–2499 | +0.47 [−0.19, +1.07] | +0.25 | −0.38 | 74 / 82 | 82 |
| Below 2000 | +0.03 [−0.16, +0.22] | +0.28 | −0.14 | 588 / 603 | 361 |
| All | +0.08 [−0.10, +0.25] | +0.27 | −0.17 | 662 / 685 | 443 |

Of 734 timed visible cuts, 443 started at or below target or tied
its display. Against the three-game mean B, 1,823 such cuts remained.
These counts can overlap. At 800–999 the displayed gain against B
was 19.88 vs 67.47 required. Only 63 players were below 800, short
of 100. Plain rank below 2000 gained 0.037 raw [−0.155, +0.228]
and 0.035 displayed [−0.327, +0.388]. Plain raw gains in the first
four bands were +0.62, +0.34, +0.38 and −0.11. There were 426
unsafe visible cuts from plain rank across the full sample.

The timed own-minus-opposite gain below 2000 was −0.246 raw
[−0.479, −0.013]. All five fitted own slopes were negative and
all five opposite slopes positive after centering. The control
may capture matchmaking or which positions arose. Its numerical
advantage is small, and a 5,000-draw interval conditional on these
fits cannot isolate the cause. This does not justify using opponent
choices to rate a player or treating an uncommon move as a mistake.

## Verification and next action

Two clean exports of `e9179981` reproduced E414, E415 and E418,
the opening input, estimates, receipts and results. Each passed
seven synthetic tests. One logical CPU, 140.22 and 137.76 seconds.
Four JSON records total 180,484 bytes. [Rerun](plan.md#reproduction)
using the E410 clock cache. No new searches, downloads, calibration
or July observations used for fitting or evaluation. No extension changes.

Close this opening approach. Revisit the separate recorded-rating
performance comparison. In June, quantify whether the broad and
rating-group references lose the same useful low flags or remove
different misleading ones. Keep performance labels separate from
the three-game strength estimate. No new flag is approved.
