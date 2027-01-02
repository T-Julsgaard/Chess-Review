# E496 · The new partial decisions alone cannot close either intermediate gap

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Stop searching for a veto restricted to these 573 decisions.**
Even if we knew the target and always picked the more accurate
of the rank and step estimates on those players, mean displayed
error would still be 0.48 points higher at 1000–1399 and 0.89
higher at 1400–1799 than rank alone. This bound applies only to
choosing between those two estimates for new partial reductions.

## Can timing tell us when to keep the higher forecast?

Use the same 10,000 general June histories. B averages three E315
forecasts, R is timed E414 rank and T the [E493 step forecast](../E493-step-benefit/RESULT.md).
The [573 new partial reductions](../E494-step-reach/RESULT.md)
formerly stayed at R under E418, then moved partway toward history.
Of these 567 had valid timing. The primary rule returns to R when
the median of four paired timed-minus-plain E489 ranks is positive.
Compare using the original difference alone and undoing every new
partial decrease. No rating enters any of these decisions.

Beginner gains are points saved in mean absolute error against B,
with 87.63 and 67.47 required on display. Intermediate gains are
relative to R and must be nonnegative. Further cuts begin at or
below the exact rating before game three on R.

| Display forecast | Below 800 | 800–999 | 1000–1399 | 1400–1799 | Overall error | Further cuts |
|---|---:|---:|---:|---:|---:|---:|
| Original step T | 151.46 | 79.94 | −4.82 | −2.17 | 173.48 | 434 |
| Median timing difference | 134.00 | 71.11 | −4.56 | −1.41 | 173.52 | 297 |
| Original timing difference | 135.59 | 71.38 | −4.61 | −1.42 | 173.52 | 300 |
| Undo all 573 | 134.00 | 63.12 | −4.27 | −0.89 | 173.51 | 197 |
| Best possible with target revealed | 151.46 | 80.06 | −0.48 | −0.89 | 171.69 | 197 |

The raw primary gains were 137.91 and 72.38 versus 90.05 and
68.73 required. Raw intermediate losses were 4.76 and 1.42.
Even the separate raw hindsight choice left losses of 0.70 and
0.90. Hindsight reversed 277 decreases on display and 279 on raw.
It demonstrates the limitation of this action set only.

## Which reversals helped?

| Rating | New partial | Timed | Reversed | Improved / worse / tied vs T | Gain vs T [95% interval] |
|---|---:|---:|---:|---:|---:|
| Below 800 | 9 | 9 | 9 | 0 / 9 / 0 | −17.46 [−29.37, −7.14] |
| 800–999 | 78 | 78 | 43 | 1 / 41 / 1 | −8.84 [−11.87, −6.06] |
| 1000–1399 | 399 | 395 | 223 | 104 / 119 / 0 | +0.26 [−0.41, 0.91] |
| 1400–1799 | 87 | 85 | 55 | 55 / 0 / 0 | +0.76 [0.56, 0.98] |
| All | 573 | 567 | 330 | 160 / 169 / 1 | −0.04 [−0.28, 0.20] |

Intervals use 5,000 paired player draws within bands, conditional
on the fits. Only 63 histories were below 800. The matched check
found 76 comparable opposite-sign pairs, one with an outcome tie
and 39 with same-direction outcomes. The positive difference
identified the harmful cut in 18 of 36 discordant pairs, 50.00%
[33.33, 66.67]. Support was below 100. This does not invalidate
the use of timing in the underlying rank estimator.

## Where the remaining losses arise

From the [E494 breakdown](../E494-step-reach/train-results.json)
the 197 unavoidable further cuts from R under this restricted choice
are 178 retained from older switches plus 19 new full reductions.
At 1000–1399 these counts are 138 and 17. At 1400–1799 all 37
retained and both new full reductions still lower an already-low
rank. Those 39 alone cost 0.89 points across the band.

Against B the primary rule inherits 1,654 further cuts and adds
122, for 1,776 total. Replacing T with R cannot raise the estimate
above R to repair a B-to-R reduction. The next comparison needs
access to both references on all players. Test scoring successive
50-point decisions from the higher of B and R, including the
earlier B-to-R gap, using nested training forecasts. Keep separate
counts for the two sources of error. No changes to either shipped
rating method.

## Reproduction

[Main](train.json) and [replay](train-replay.json) reproduced
the E493 and E494 evidence and matched the normalized records,
[receipts](train-receipt.json) and results. Frozen source
`6ad8ba5d1285b3bf2b241e1173b6df357d5c3dac`, run
`5df9c3c486d84e538f3a1eab9a80488a`. Times were 90.520 and 90.993 seconds
on one logical CPU. Four JSON files total 216,511 bytes. All 722
tests, source and engine checks passed. No protocol deviations,
new searches, downloads or July evaluation.
