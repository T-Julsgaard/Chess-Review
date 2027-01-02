# E432 · Enough defensive opportunities, weak evidence for the combined rate

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Do not fit the combined response rate.** The primary comparison
had enough matched players, and adding material safety outperformed
engine loss alone by 2.08 percentage points. But the combined measure
chose the more beneficial rating reduction only 51.12% of the time
with ties counting half. Its 95% interval includes chance. Material
safety alone had a stronger secondary result requiring replication.

## Opportunities

Consider the same [E431](../E431-stationary-targets/RESULT.md) June
sample. A switch is possible when the E321 history H displays below
both the three-game mean E315 B and E414 rank R. The timed R group
included 3,519 people. Across 291,543 nonforced decisions outside
check, 35,541 positions allowed a hypothetical clean capture of a
nonpawn if the opponent had the turn. Of these, 10,174 followed a
capture and may be part of an exchange. In 32,256 the engine's first
choice avoided both a profitable material capture and immediate mate.

For those 32,256 opportunities, 29,544 responses avoided both threats
and 28,142 cost less than 0.10 expected points. The combined test
required both conditions. It counted 26,482 effective responses.
The hypothetical turn reversal is a static test. It cannot establish
a player's intent or the value of a sacrifice.

| Rating | Eligible | At least 1 | At least 3 | At least 5 | Multiple games | Primary support | E418 switches supported | Further cuts among them |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Below 800 | 58 | 58 | 56 | 52 | 57 | 55 | 44 | 0 |
| 800–999 | 316 | 316 | 309 | 286 | 309 | 305 | 173 | 2 |
| 1000–1399 | 1,750 | 1,747 | 1,700 | 1,541 | 1,694 | 1,671 | 341 | 133 |
| 1400–1799 | 1,194 | 1,191 | 1,149 | 1,010 | 1,138 | 1,119 | 54 | 53 |
| 1800–1999 | 148 | 148 | 142 | 119 | 137 | 134 | 3 | 3 |
| 2000–2499 | 53 | 52 | 50 | 43 | 49 | 49 | 0 | 0 |
| All | 3,519 | 3,512 | 3,406 | 3,051 | 3,384 | 3,333 | 615 | 191 |

Primary support required at least three opportunities in at least
two games. It covered 615 of the original 637 timed switches,
including 191 of 200 further cuts from low or equal rank estimates.
Perfect selection of only beneficial switches among supported players
could save 174.48 and 135.79 displayed points versus B in the two
beginner bands. Those are hindsight ceilings. The ability to reach
these players does not establish an ability to help them.

## Do successful defenses separate similar players?

Pairs have identical broader E321 and strict E431 material error
counts and similar forecasts, decision counts, costly errors and
total loss. Neither response rates nor rating labels influenced
pairing. We ask whether the player with the lower response rate
benefits more from switching R to H against the exact rating before
game three. For opportunity counts the prediction is that a higher
count identifies the larger benefit. Ties in the prediction or
outcome count half. Intervals use 5,000 draws of matched pairs.

| Timed comparison | All 1,518 pairs [95% limits] | 514 opposite cases [95% limits] |
|---|---:|---:|
| Effective response, primary | 51.12% [48.91, 53.23] | 51.26% [47.28, 55.35] |
| Material safety alone | 53.10% [51.22, 54.91] | 54.86% [51.46, 58.27] |
| Low loss alone | 49.04% [46.94, 51.09] | 47.86% [43.97, 51.75] |
| Opportunity count | 49.60% [47.43, 51.84] | 49.81% [45.72, 53.89] |
| Effective minus low loss, percentage points | +2.08 [0.30, 3.82] | +3.40 [0.19, 6.52] |

In opposite cases one switch helps while the other lowers a display
already at or below target. The effective comparison tied on 380
pairs overall and 41 opposite cases. The primary accuracy interval
failed the requirement to exclude chance. The plain version scored
52.42% [50.26, 54.56] on 1,547 pairs. These populations overlap.
With at least one opportunity, timed effective ordering was 51.24%
[49.13, 53.33] on 1,607 pairs. Requiring at least five over multiple
games gave 49.71% [47.34, 52.01] on 1,371. Comparisons are exploratory,
conditional on fixed pairs and forecasts, without adjustment for
multiple tests. No person's estimate changed in this diagnostic.

## Verification and next action

Two clean exports of `21b40145` reproduced E431 counts and results,
including prior controls. Six synthetic tests passed per run,
including independent FEN reconstruction, turn and en passant
restoration and order-invariant matching. Runs took 185.21 and
186.14 seconds on one logical CPU. Four JSON files total 135,815
bytes. Each ignored cache is 163,335 bytes under
`research/runs/E432/b732d30fd8cc48f08010debb0662dd1f`.
See [reproduction](plan.md#reproduction). No downloads, new engine
searches, evaluation months or production changes.

Keep the primary result inconclusive. Before considering a new
model, check the secondary material-only ordering on disjoint
players with the same three-opportunity rule, matched comparisons
and frozen forecasts. Keep the existing combined and loss-only
measures for comparison. No tuning on evaluation players.
