# E413 · Better ordering at a fixed scale still allows unsafe reductions

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Retain the rank signal for separate testing. Do not use the
score conversion.** Assigning the same list of three-game scores
according to the new ordering reduced displayed absolute error in
every rating band. Both beginner gains were about 20 points, below
the required 88 and 67. Of 3,469 lower displays, 1,490 had started
at or below the recorded rating. Individual protection failed.

## Can the model tell who is stronger?

Fit percentile rank within training players. Test on players excluded
by whole cells of matching displayed forecasts and time control.
B is the three-game mean of E315 direct. Plain learns ranks with
190 inputs including time control. Pace adds 12 clock summaries.
Both use the same timed training people and the plain model for
missing clocks. For a beginner paired with an intermediate player,
the table reports how often the beginner ranked lower, with half
credit for a tie. Gains are percentage points with paired 95% limits.

| Bands paired | B | Plain | Pace | Pace gain vs B | Pace gain vs plain |
|---|---:|---:|---:|---:|---:|
| Below 800 vs 1000–1399 | 91.05% | 93.43% | 94.65% | +3.60 [1.39, 5.91] | +1.22 [0.33, 2.25] |
| Below 800 vs 1400–1799 | 98.13% | 98.99% | 99.45% | +1.32 [0.41, 2.51] | +0.46 [0.12, 0.98] |
| 800–999 vs 1000–1399 | 79.11% | 81.43% | 82.75% | +3.64 [2.41, 4.90] | +1.32 [0.76, 1.91] |
| 800–999 vs 1400–1799 | 94.51% | 96.07% | 96.82% | +2.31 [1.68, 2.97] | +0.75 [0.51, 1.01] |

All eight lower limits cleared zero. Most of the gain over B was
already present without elapsed time. Only 63 people below 800
contributed to the first two rows, short of the 100 required for
confirmation. Pair counts do not enlarge this sample.

## Keeping the rating numbers fixed

Within each held fold, sort the original B values and reassign them
according to each new ordering. This requires other players' forecasts
at evaluation time. It is a diagnostic, unsuitable for rating a lone
player. The target is exact game-three pregame blitz rating. Lower
mean absolute error is better. Further cuts start at or below target.

| Rating | Players | B error | Plain error | Pace error | Improvement over B [95% limits] | Further cuts / cuts |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 63 | 397.98 | 385.29 | 377.35 | +20.63 [0.79, 41.27] | 0 / 24 |
| 800–999 | 363 | 277.59 | 267.68 | 257.42 | +20.17 [12.14, 28.19] | 0 / 157 |
| 1000–1399 | 2,902 | 164.11 | 156.31 | 153.03 | +11.08 [8.56, 13.62] | 91 / 1,192 |
| 1400–1799 | 4,118 | 129.40 | 123.32 | 120.02 | +9.38 [7.34, 11.39] | 704 / 1,366 |
| 1800–1999 | 1,496 | 230.32 | 223.14 | 222.64 | +7.68 [4.27, 11.08] | 412 / 447 |
| 2000–2499 | 1,058 | 352.04 | 341.45 | 340.79 | +11.25 [7.47, 15.22] | 283 / 283 |
| Under 2000 | 8,942 | 165.46 | 158.43 | 155.29 | +10.16 [8.76, 11.54] | 1,207 / 3,186 |
| All | 10,000 | 185.20 | 177.79 | 174.92 | +10.28 [8.94, 11.59] | 1,490 / 3,469 |

Timing added 2.88 [2.15, 3.59] points overall versus plain. Below
800 its additional 7.94 [−3.17, 19.05] points are uncertain.
At 800–999 it added 10.26 [6.06, 14.60]. The 304 lowered ties to
the rounded rating can overlap with further cuts. Before rounding
there were 2,452 further cuts out of 5,084. Raw gains in the two
beginner groups were 24.43 and 22.00 against 90.05 and 68.73
required. Neither scale lost on average in either intermediate band.

## Can a different shared scale fix it?

Even with hindsight, a nondecreasing conversion of the pace rank
needs at least 228 further displayed cuts to retain half the E321
plain gains in both beginner bands. Capping B by that conversion
needs at least 101. The same lower bounds without timing are 284
and 145. These are optimistic necessary costs. The bound ignores
intermediate means, raw safety and rounded ties above the target.
It applies to these held ranks under one shared mapping only.

Next, test whether the ordering gains survive a single-player
conversion learned on training data alone. Keep the two models
separate. Any independent check should lock the scale before
evaluation and distinguish rank evidence from deployment safety.

## Verification

Two clean exports of `65db4aa4` reproduced E410 input and output,
all held models, forecasts, receipts and results. Reversing held
ratings left every learned rank and fit unchanged. Five synthetic
checks passed each time. Study stages took 66.71 and 66.74 seconds
on one logical CPU. Four retained JSON files total 137,663 bytes.
[Rerun](plan.md#reproduction) with the E410 cache. Intervals use
5,000 paired player draws conditional on fits and exchanges. They
omit repeated June exploration and refitting. No new searches,
July inputs or production changes.
