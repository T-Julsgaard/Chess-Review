# E495 · Costly recaptures do not distinguish useful reductions

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Do not train on this feature.** Among 103 timed pairs in which
one player benefited and the other lost, the higher rate identified
the right recipient 47.09% of the time with ties credited halfway.
Only 13 beginner histories could contribute information to the
within-game control, below 20 required. Plain results also failed.

## What was observed?

Reconstruct all E494 new partial reductions, comparing E493's
first partial reduction from unchanged E418 rank against leaving
that rank alone. Evaluate displayed absolute error against exact
rating before game three. The two sets share 387 histories. In
total we replayed 810 distinct histories (2,430 games) using the
saved SF19 Lite 20,000-node evaluations and legal move histories.

An opportunity follows an opponent capture. The player can take
that piece back or play a different reply and the engine prefers
a different reply. A costly recapture loses at least 0.10 expected
points on both scales. No claim about intent or speed is possible.

| Timed group | Players | With opportunity | With costly recapture | Informative for shuffle | Opportunities | Costly recaptures |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 9 | 9 | 2 | 1 | 34 | 3 |
| 800–999 | 78 | 73 | 17 | 12 | 252 | 18 |
| 1000–1399 | 399 | 388 | 115 | 84 | 1,436 | 138 |
| 1400–1799 | 87 | 86 | 26 | 17 | 342 | 30 |
| All | 573 | 556 | 160 | 114 | 2,064 | 189 |

Players took back the capturing piece 869 times. Across all
opportunities 341 replies were costly. Shuffling which replies
were costly within the same game gives an exact expectation of
169.05 costly recaptures. A game is informative only if both
recapture and loss status vary. The observed excess appeared in
both helpful and harmful reductions.

| Effect of timed reduction | Players | Informative | Observed | Shuffle expectation |
|---|---:|---:|---:|---:|
| Helped | 293 | 57 | 100 | 88.82 |
| Hurt | 277 | 57 | 88 | 79.23 |
| Tied | 3 | 0 | 1 | 1.00 |
| Already-low rank, subset of hurt | 237 | 45 | 75 | 67.15 |

## Matched comparison

Match within fold, clock availability and displayed reduction,
with limits on three raw forecasts, overall costly decision rate
and opportunity count. Of 203 disjoint timed pairs, 103 had one
helped and one hurt, with 63 ties on recapture rate. For plain
forecasts 112 of 233 pairs had opposing outcomes, with 73 ties.
Use 5,000 paired resamples for conditional 95% limits.

| Higher value predicts helpful reduction | Timed | Plain |
|---|---:|---:|
| Costly recaptures per opportunity | 47.09% [41.26, 52.91] | 48.66% [43.30, 54.02] |
| Excess above within-game shuffle | 52.91% [47.57, 58.74] | 50.00% [45.09, 54.91] |
| Overall costly decision rate | 45.63% [35.92, 55.34] | 61.61% [52.68, 70.54] |

The paired advantage over overall error rate was +1.46 percentage
points [−10.68, 12.62] with clocks and −12.95 [−23.21, −2.68]
without. The plain control was descriptive and used different
pairs. Do not select a correction from that result. Of 624 plain
players, 604 had opportunities and 119 were informative, including
only ten beginners. No new model, threshold or extension change.

Next test whether a consistent increase from including timing can
identify harmful timed reductions. Compare the signed difference
of paired E489 rank forecasts with the original difference. Measure
the best possible outcome if only new partial reductions can change.

## Verification

Frozen source `102d08593177cf826a371e6ef1ee71b74565459b`, run
`22d3a737d9354d84a9116fece2281f0f`. [Main](train.json) and
[replay](train-replay.json) verified the earlier decisions, selection,
fit and game counts and E311 measures. The 36-history pilots projected
743 and 741 seconds including the E432 safety allowance. Actual
runs used 150.377 and 148.775 seconds on one logical CPU. Both
16,119-byte ignored counter archives, normalized records,
[receipts](train-receipt.json) and results matched. Four tracked
JSON files total 129,148 bytes. All 717 tests and source and engine
checks passed. No protocol deviations, evaluation data or new searches.
