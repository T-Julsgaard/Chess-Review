# E489 · A stable recommendation can still lower an already low rating

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject the stability check for serving.** With timing, the
strict rule cut the number of additional reductions from a low
rank estimate from 200 to 52. It gave up half of the 800–999
gain and missed both beginner targets. The adjustment cannot
undo any of the 1,654 further reductions already present in the
underlying rank forecast. No rating or performance changes.

## How well did training sensitivity identify harm?

Use 10,000 general histories, one per player, and the exact blitz
rating before game three. B averages the three E315 forecasts.
R is the E414 rank estimate. The [E418](../E418-switch-benefit/RESULT.md)
protected rule sometimes substitutes the lower E321 history H.
A further reduction here starts with displayed R already at or
below the exact target. All such cuts necessarily raise error.
Other harmful cuts, including overshoots, are counted separately.

Hold each player's entire comparison cell out of training. Remove
one of the remaining four folds at a time and refit the rank,
conversion and switch. Test the variation in predicted benefit
across the four fits against the original score and rank variation.

Of 637 original timed switches, 486 matched in 243 disjoint pairs
by original margin bin, displayed reduction, fold and clock
availability. In 103 pairs only one switch began at or below target.

| Matched outcome | Pairs | Greater benefit variation identifies harm | Smaller original score | Difference in percentage points, 95% limits |
|---|---:|---:|---:|---:|
| Timed, already low | 103 | 54.37% | 46.60% | +7.77 [−5.83, +21.36] |
| Timed, increased error | 109 | 55.96% | 52.29% | +3.67 [−9.17, +16.51] |
| Plain, already low | 114 | 50.88% | 45.61% | +5.26 [−7.02, +17.54] |
| Plain, increased error | 131 | 49.62% | 46.56% | +3.05 [−9.16, +15.27] |

The primary timed interval was 45.63–63.11% for variation alone.
Rank variation alone scored 45.63%. The 5,000 paired draws keep
fold counts fixed, conditional on fitted models. There is no clear
evidence of an advantage over chance or over the original score.
Estimates from refits share players. They cannot establish a
confidence level for any individual's strength.

## What changes on the full sample?

Unanimous requires positive predicted benefit in all four fits.
Strict additionally requires mean benefit greater than twice its
sample standard deviation. Both only filter original switches.
All values below are **reductions** in displayed mean absolute
error. Beginners are compared with B and intermediates with R.
All rows use the same players and rounding to 50 points.

| Rule | Switches | Further cuts vs R | Below 800 | 800–999 | 1000–1399 | 1400–1799 |
|---|---:|---:|---:|---:|---:|---:|
| Timed E418 | 637 | 200 | 146.70 | 71.23 | −6.35 | −2.01 |
| Timed unanimous | 354 | 106 | 118.13 | 51.61 | −3.52 | −1.00 |
| Timed strict | 183 | 52 | 84.00 | 35.72 | −2.36 | −0.15 |
| Plain E418 | 670 | 224 | 157.02 | 64.70 | −7.64 | −2.93 |
| Plain unanimous | 311 | 94 | 97.49 | 38.15 | −4.09 | −0.78 |
| Plain strict | 159 | 44 | 49.08 | 23.99 | −2.30 | −0.21 |

The required beginner gains are 87.63 and 67.47. Before rounding
the timed strict rule gained 86.33 and 37.67 against targets
90.05 and 68.73. It lost 2.45 and 0.16 against R for intermediates.
Overall displayed error decreased 0.24 relative to R, yet 79 of
183 switches worsened the estimate, 57 by at least 100. Twenty
began at the rounded target, overlapping the further-cut count.
Only 63 players were below 800 against a minimum of 100.

## Where the downward errors originate

Relative to B, the timed rank stage already made 1,654 cuts from
an estimate at or below target. E418 left all of these in place,
compounded 62 and introduced 117 more, for 1,771 total. Strict
retained all 1,654, compounded 17 and added 21, for 1,675 total.
Compounded cases are part of the original set. The 52 figure
uses R as the starting point and cannot be added to 1,654.

Next check sensitivity of the earlier B-to-R change directly.
Compare the original ranking with conservative moves that stop
at the closest estimate supported by all refits. Keep the two
stages distinct. No deployment decision from these June results.

## Reproduction

Source `21fba3479cd0b3bd94ecb08e0706ae9860aebc70`, run
`91fd0b8666da4e9787e5679098dde237`. [Main](train.json) and
[replay](train-replay.json) took 125.220 and 125.546 seconds on
one logical CPU. The first three-fold refit passed in 1.377
and 1.375 seconds. Both runs reproduced E414–418 results, verified
all ten three-fold rank bundles against E418 and made the same
predictions after reversing excluded labels. The [receipt](train-receipt.json),
normalized records, aggregate results and 2,086,794-byte compressed
forecast archives matched. Four tracked JSON files total 313,219
bytes. All 678 tests, source checks and engine hashes passed.
No protocol deviations. No new searches.
